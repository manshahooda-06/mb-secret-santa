import express from 'express';
import { createClient } from '@supabase/supabase-js';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from 'node:crypto';
import { derange } from './draw.js';

const { SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, JWT_SECRET, PORT = 3000 } = process.env;
// Don't crash at import time (that is what shows up as FUNCTION_INVOCATION_FAILED on Vercel).
const missing = ['SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY', 'JWT_SECRET'].filter((k) => !process.env[k]);
if (missing.length) console.error('Missing env vars: ' + missing.join(', '));
const db = missing.length ? null : createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });

const ok = (r) => { if (r.error) throw r.error; return r.data; };
const bad = (status, msg, extra = {}) => Object.assign(new Error(msg), { status, ...extra });
const fail = (s, e) => {
  if (!e.status) console.error(e);
  s.status(e.status || 500).json({ error: e.status ? e.message : 'Something went wrong', ...(e.extra || {}) });
};
const wrap = (f) => (q, s, n) => f(q, s, n).catch((e) => fail(s, e));
const guard = (f) => (q, s, n) => f(q).then(() => n(), (e) => fail(s, e)); // middleware: runs f, then next()
const sha = (t) => crypto.createHash('sha256').update(t).digest('hex');
const rpin = () => String(crypto.randomInt(0, 10000)).padStart(4, '0');
const COLORS = ['#b3342a', '#3b5ba5', '#2f7d6d', '#7a3b6e', '#d9674f', '#4a6fa5', '#8a4b3c', '#3f8a6c'];
const isPin = (p) => /^\d{4}$/.test(String(p));

const app = express();
app.use(express.json({ limit: '100kb' }));
app.use(express.static('public'));
app.use('/api', (q, s, n) => missing.length ? s.status(500).json({ error: 'Server not configured. Missing env vars: ' + missing.join(', ') }) : n());

// ---------- helpers ----------
async function groupBySlug(slug) {
  const g = ok(await db.from('groups').select('*').eq('slug', slug).maybeSingle());
  if (!g) throw bad(404, 'Group not found');
  return g;
}
async function questionsOf(gid) {
  const rows = ok(await db.from('questions').select('id,prompt,required,position,options,allow_other').eq('group_id', gid).order('position'));
  return rows.map(({ allow_other, ...r }) => ({ ...r, allowOther: allow_other }));
}
const qrow = (gid, x, i) => ({
  group_id: gid, position: i, prompt: x.prompt.trim(), required: !!x.required,
  options: (Array.isArray(x.options) ? x.options : []).map((o) => String(o).trim()).filter(Boolean).slice(0, 12),
  allow_other: !!x.allowOther,
});
// joined = chose their own PIN, done = answered every required question
async function memberStatus(g) {
  const [members, qs] = await Promise.all([
    db.from('members').select('id,name,color,pin_changed,pin_reset').eq('group_id', g.id).order('name').then(ok),
    questionsOf(g.id),
  ]);
  const req = qs.filter((q) => q.required).map((q) => q.id);
  const ans = members.length ? ok(await db.from('answers').select('member_id,question_id,body').in('member_id', members.map((m) => m.id))) : [];
  return members.map((m) => {
    const mine = new Set(ans.filter((a) => a.member_id === m.id && a.body.trim()).map((a) => a.question_id));
    const joined = m.pin_changed && !m.pin_reset;
    return { id: m.id, name: m.name, color: m.color, joined, done: joined && req.every((id) => mine.has(id)) };
  });
}
const adminAuth = guard(async (q) => {
    const g = await groupBySlug(q.params.slug);
    const t = q.get('x-admin-token') || '';
    const a = Buffer.from(sha(t)), b = Buffer.from(g.admin_hash);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) throw bad(401, 'Not the organiser');
    q.g = g;
});
const memberAuth = guard(async (q) => {
    let p;
    try { p = jwt.verify((q.get('authorization') || '').replace('Bearer ', ''), JWT_SECRET); } catch { throw bad(401, 'Please sign in again'); }
    const m = ok(await db.from('members').select('*').eq('id', p.mid).maybeSingle());
    if (!m) throw bad(401, 'Please sign in again');
    q.m = m;
    q.g = ok(await db.from('groups').select('*').eq('id', m.group_id).single());
});
const notDrawn = (g) => { if (g.status === 'drawn') throw bad(409, 'The names are already drawn'); };

// ---------- create group ----------
app.post('/api/groups', wrap(async (q, s) => {
  const { name, date, cap, members = [], questions = [] } = q.body;
  if (!name?.trim()) throw bad(400, 'Give the group a name');
  const names = members.map((m) => m.name?.trim()).filter(Boolean);
  if (names.length < 3) throw bad(400, 'You need at least 3 people');
  if (new Set(names.map((n) => n.toLowerCase())).size !== names.length) throw bad(400, 'Two people share a name. Add a last initial.');
  const adminToken = crypto.randomBytes(24).toString('hex');
  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 30) + '-' + crypto.randomBytes(2).toString('hex');
  const g = ok(await db.from('groups').insert({ slug, name: name.trim(), exchange_date: date || null, price_cap: cap || null, admin_hash: sha(adminToken) }).select().single());
  const pins = members.filter((m) => m.name?.trim()).map((m) => ({ name: m.name.trim(), pin: isPin(m.pin) ? String(m.pin) : rpin() }));
  ok(await db.from('members').insert(await Promise.all(pins.map(async (p, i) => ({ group_id: g.id, name: p.name, color: COLORS[i % COLORS.length], pin_hash: await bcrypt.hash(p.pin, 8) })))));
  const qs = questions.filter((x) => x.prompt?.trim());
  if (qs.length) ok(await db.from('questions').insert(qs.map((x, i) => qrow(g.id, x, i))));
  s.json({ slug, adminToken, pins });
}));

// ---------- public group info ----------
app.get('/api/g/:slug', wrap(async (q, s) => {
  const g = await groupBySlug(q.params.slug);
  s.json({ name: g.name, date: g.exchange_date, cap: g.price_cap, status: g.status, members: await memberStatus(g) });
}));

// ---------- participant ----------
app.post('/api/g/:slug/login', wrap(async (q, s) => {
  const g = await groupBySlug(q.params.slug);
  const m = ok(await db.from('members').select('*').eq('id', q.body.memberId).eq('group_id', g.id).maybeSingle());
  if (!m) throw bad(404, 'No such person in this group');
  if (m.locked_until && new Date(m.locked_until) > new Date())
    throw bad(429, 'Too many tries', { extra: { retryIn: Math.ceil((new Date(m.locked_until) - Date.now()) / 1000) } });
  if (!(await bcrypt.compare(String(q.body.pin ?? ''), m.pin_hash))) {
    const f = m.fails + 1, wait = f >= 5 ? 30 * 2 ** (f - 5) : 0;
    ok(await db.from('members').update({ fails: f, locked_until: wait ? new Date(Date.now() + wait * 1000).toISOString() : null }).eq('id', m.id));
    throw bad(401, 'That PIN doesn’t match', { extra: { triesLeft: Math.max(0, 5 - f), retryIn: wait } });
  }
  ok(await db.from('members').update({ fails: 0, locked_until: null }).eq('id', m.id));
  s.json({ token: jwt.sign({ mid: m.id }, JWT_SECRET, { expiresIn: '14d' }), mustSetPin: !m.pin_changed || m.pin_reset, wasReset: m.pin_reset && m.pin_changed });
}));

app.post('/api/me/pin', memberAuth, wrap(async (q, s) => {
  if (!isPin(q.body.pin)) throw bad(400, 'Use exactly 4 digits');
  if (await bcrypt.compare(String(q.body.pin), q.m.pin_hash)) throw bad(400, 'Pick a different PIN from the one you were given');
  ok(await db.from('members').update({ pin_hash: await bcrypt.hash(String(q.body.pin), 10), pin_changed: true, pin_reset: false }).eq('id', q.m.id));
  s.json({ ok: true });
}));

app.get('/api/me', memberAuth, wrap(async (q, s) => {
  const [qs, mine, status] = await Promise.all([
    questionsOf(q.g.id),
    db.from('answers').select('question_id,body').eq('member_id', q.m.id).then(ok),
    memberStatus(q.g),
  ]);
  const answers = Object.fromEntries(mine.map((a) => [a.question_id, a.body]));
  s.json({
    me: { id: q.m.id, name: q.m.name, color: q.m.color, mustSetPin: !q.m.pin_changed || q.m.pin_reset, revealed: q.m.revealed },
    group: { name: q.g.name, date: q.g.exchange_date, cap: q.g.price_cap, status: q.g.status },
    questions: qs, answers, members: status,
    answered: qs.filter((x) => x.required).every((x) => (answers[x.id] || '').trim()),
  });
}));

app.put('/api/me/answers', memberAuth, wrap(async (q, s) => {
  const qs = new Set((await questionsOf(q.g.id)).map((x) => x.id));
  const rows = Object.entries(q.body.answers || {}).filter(([id]) => qs.has(id))
    .map(([question_id, body]) => ({ member_id: q.m.id, question_id, body: String(body).slice(0, 1000), updated_at: new Date().toISOString() }));
  if (rows.length) ok(await db.from('answers').upsert(rows));
  s.json({ ok: true });
}));

app.post('/api/me/reveal', memberAuth, wrap(async (q, s) => {
  ok(await db.from('members').update({ revealed: true }).eq('id', q.m.id));
  s.json({ ok: true });
}));

// The only place an assignment is ever returned, and only to the giver.
app.get('/api/me/giftee', memberAuth, wrap(async (q, s) => {
  const a = ok(await db.from('assignments').select('receiver_id').eq('giver_id', q.m.id).maybeSingle());
  if (!a) throw bad(409, 'The names haven’t been drawn yet');
  const r = ok(await db.from('members').select('name,color').eq('id', a.receiver_id).single());
  const qs = await questionsOf(q.g.id);
  const ans = ok(await db.from('answers').select('question_id,body,updated_at').eq('member_id', a.receiver_id));
  s.json({
    name: r.name, color: r.color, cap: q.g.price_cap, date: q.g.exchange_date,
    answers: qs.map((x) => ({ prompt: x.prompt, body: ans.find((y) => y.question_id === x.id)?.body || '' })),
  });
}));

// ---------- admin (no route here can return an assignment or a PIN hash) ----------
app.get('/api/admin/:slug', adminAuth, wrap(async (q, s) => {
  const g = q.g;
  s.json({ name: g.name, date: g.exchange_date, cap: g.price_cap, status: g.status, questions: await questionsOf(g.id), members: await memberStatus(g) });
}));
app.patch('/api/admin/:slug', adminAuth, wrap(async (q, s) => {
  notDrawn(q.g);
  const u = {}; const b = q.body;
  if (b.name?.trim()) u.name = b.name.trim();
  if ('date' in b) u.exchange_date = b.date || null;
  if ('cap' in b) u.price_cap = b.cap || null;
  ok(await db.from('groups').update(u).eq('id', q.g.id));
  s.json({ ok: true });
}));
app.put('/api/admin/:slug/questions', adminAuth, wrap(async (q, s) => {
  notDrawn(q.g);
  ok(await db.from('questions').delete().eq('group_id', q.g.id));
  const qs = (q.body.questions || []).filter((x) => x.prompt?.trim());
  if (qs.length) ok(await db.from('questions').insert(qs.map((x, i) => qrow(q.g.id, x, i))));
  s.json({ ok: true });
}));
app.post('/api/admin/:slug/members', adminAuth, wrap(async (q, s) => {
  notDrawn(q.g);
  const pin = isPin(q.body.pin) ? String(q.body.pin) : rpin();
  const { count } = await db.from('members').select('id', { count: 'exact', head: true }).eq('group_id', q.g.id);
  ok(await db.from('members').insert({ group_id: q.g.id, name: String(q.body.name || '').trim(), color: COLORS[(count || 0) % COLORS.length], pin_hash: await bcrypt.hash(pin, 8) }));
  s.json({ pin });
}));
app.post('/api/admin/:slug/reset-pin', adminAuth, wrap(async (q, s) => {
  const pin = rpin();
  ok(await db.from('members').update({ pin_hash: await bcrypt.hash(pin, 8), pin_reset: true, fails: 0, locked_until: null }).eq('id', q.body.memberId).eq('group_id', q.g.id));
  s.json({ pin }); // the person sees a "your PIN was reset" notice; answers and giftee stay private
}));
app.delete('/api/admin/:slug/members/:id', adminAuth, wrap(async (q, s) => {
  const { id } = q.params;
  const all = ok(await db.from('members').select('id').eq('group_id', q.g.id));
  if (!all.some((m) => m.id === id)) throw bad(404, 'No such member');
  if (all.length <= 3) throw bad(409, 'You need at least 3 people');
  if (q.g.status === 'drawn') { // their Santa inherits their giftee, so only one match changes
    const mine = ok(await db.from('assignments').select('receiver_id').eq('giver_id', id).maybeSingle());
    const santa = ok(await db.from('assignments').select('giver_id').eq('receiver_id', id).maybeSingle());
    if (mine && santa) ok(await db.from('assignments').update({ receiver_id: mine.receiver_id }).eq('giver_id', santa.giver_id));
  }
  ok(await db.from('members').delete().eq('id', id));
  s.json({ ok: true });
}));
app.post('/api/admin/:slug/draw', adminAuth, wrap(async (q, s) => {
  const g = q.g;
  if (g.status === 'drawn' && !q.body.redraw) throw bad(409, 'Already drawn. Redrawing changes everyone’s match.');
  let st = await memberStatus(g);
  const waiting = st.filter((m) => !m.done);
  if (waiting.length && !q.body.skipIncomplete) throw bad(409, `${waiting.length} still to answer`, { extra: { waiting: waiting.map((m) => m.name) } });
  if (waiting.length) { // draw without them: remove who isn't ready
    ok(await db.from('members').delete().in('id', waiting.map((m) => m.id)));
    st = st.filter((m) => m.done);
  }
  if (st.length < 3) throw bad(422, 'You need at least 3 ready people to draw');
  const ids = st.map((m) => m.id);
  const p = derange(ids, g.exclusions);
  if (!p) throw bad(422, 'No valid draw exists. Relax a “don’t pair” rule.');
  ok(await db.from('assignments').delete().in('giver_id', ids));
  ok(await db.from('assignments').insert(ids.map((id, i) => ({ giver_id: id, receiver_id: p[i] }))));
  ok(await db.from('members').update({ revealed: false }).in('id', ids));
  ok(await db.from('groups').update({ status: 'drawn' }).eq('id', g.id));
  s.json({ ok: true }); // deliberately returns nothing about who got whom
}));

export default app; // Vercel runs the exported app; locally we listen ourselves
if (!process.env.VERCEL) app.listen(PORT, () => console.log(`Secret Santa running on http://localhost:${PORT}`));
