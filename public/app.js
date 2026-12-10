'use strict';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const app = $('#app');
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const buzz = (n = 8) => { try { navigator.vibrate?.(n); } catch {} };
const av = (m, s = 48, cls = '') => `<div class="av ${cls}" style="--s:${s}px;background:${m.color}">${esc((m.name || '?').trim()[0]?.toUpperCase())}</div>`;
const fmtDate = (d) => d ? new Date(d + 'T00:00').toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' }) : 'Date to be decided';
const rupee = (n) => n ? '₹' + Number(n).toLocaleString('en-IN') : 'No limit';
const pill = (t, act, cls = 'berry', x = '') => `<button class="pill ${cls}" data-act="${act}" ${x}>${t}</button>`;
const shake = (el) => { el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); buzz([20, 40, 20]); };
const A = {};
document.addEventListener('click', (e) => { const t = e.target.nodeType === 1 ? e.target : e.target.parentElement; const b = t?.closest('[data-act]'); if (b) A[b.dataset.act]?.(b, e); });
function toast(t) { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove('on'), 2400); }
function show(cls, html) { app.className = 'screen ' + cls; app.innerHTML = html; void app.offsetWidth; app.classList.add('in'); window.scrollTo(0, 0); }
function sheet(html) { const s = $('#sheet'); s.innerHTML = `<div>${html}</div>`; s.classList.add('on'); s.onclick = (e) => { if (e.target === s) A.close(); }; }
A.close = () => $('#sheet').classList.remove('on');
function ask(msg, yes, fn) { sheet(`<h2>${msg}</h2><div class="row"><button class="pill ghost" style="color:#2a1c18;background:#e9dedb" data-act="close">Cancel</button><button class="pill berry" id="yes">${yes}</button></div>`); $('#yes').onclick = () => { A.close(); fn(); }; }
async function copy(t, msg = 'Copied') { try { await navigator.clipboard.writeText(t); toast(msg); } catch { prompt('Copy this:', t); } }
async function share(text, url) { if (navigator.share) { try { await navigator.share({ text, url }); return; } catch (e) { if (e.name === 'AbortError') return; } } copy(url ? text + ' ' + url : text, 'Copied to share'); }
async function api(path, { method = 'GET', body, role, slug } = {}) {
  const h = { 'content-type': 'application/json' }, t = role && localStorage.getItem(role + ':' + slug);
  if (t) h[role === 'a' ? 'x-admin-token' : 'authorization'] = role === 'a' ? t : 'Bearer ' + t;
  const r = await fetch('/api' + path, { method, headers: h, body: body && JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(j.error || 'Something went wrong'), j, { status: r.status });
  return j;
}
function swipe(done) {
  const el = $('.swipe'), th = $('.thumb', el), lab = $('span', el); let x0 = 0, on = false;
  const max = () => el.clientWidth - th.offsetWidth - 12, X = (e) => Math.max(0, Math.min(max(), e.clientX - x0));
  th.onpointerdown = (e) => { on = true; x0 = e.clientX; th.style.transition = 'none'; th.setPointerCapture(e.pointerId); };
  th.onpointermove = (e) => { if (!on) return; th.style.transform = `translateX(${X(e)}px)`; lab.style.opacity = 1 - X(e) / max(); };
  th.onpointerup = (e) => {
    if (!on) return; on = false; th.style.transition = '';
    if (X(e) > max() * .8) { th.style.transform = `translateX(${max()}px)`; buzz(15); setTimeout(done, 200); } else { th.style.transform = ''; lab.style.opacity = 1; }
  };
}
const confetti = () => { for (let i = 0; i < 46; i++) { const c = document.createElement('i'); c.className = 'conf'; c.style.cssText = `left:${Math.random() * 100}vw;background:${['#b3342a', '#2f7d6d', '#3b5ba5', '#f4eeee', '#d9674f'][i % 5]};animation-delay:${Math.random() * .4}s`; document.body.appendChild(c); setTimeout(() => c.remove(), 2400); } };

const gift = (w = 200) => `<img class="gift" src="/assets/gift.png?v=3" alt="" width="${w}" style="width:${w}px">`;
const sack = `<img class="sack" src="/assets/sack.png?v=3" alt="">`;
const cottage = `<img class="cottage" src="/assets/cottage.png" alt="">`;
const tree = (ms) => {
  const rows = []; let i = 0, n = 1;
  while (i < ms.length) { rows.push(ms.slice(i, i + n)); i += n; n++; }
  const size = ms.length > 10 ? 28 : ms.length > 6 ? 32 : 40;
  const top = 34, bottom = 76;
  const spots = rows.map((row, ri) => {
    const y = rows.length === 1 ? 52 : top + (bottom - top) * ri / (rows.length - 1);
    const spread = 8 + ((y - 28) / 60) * 20;
    return row.map((m, ci) => {
      const x = row.length === 1 ? 50 : 50 - spread + (spread * 2) * ci / (row.length - 1);
      const state = m.done ? 'o-on' : m.joined ? 'o-half' : 'o-dim';
      return `<div class="orn" style="left:${x}%;top:${y}%">${av(m, size, state)}</div>`;
    }).join('');
  }).join('');
  return `<div class="tree-wrap"><img src="/assets/tree.png?v=3" alt="">${spots}</div>`;
};

// ============ routing ============
const blankQ = (prompt = '', required = false) => ({ prompt, required, options: [], allowOther: false });
let D = { name: '', date: '', cap: 1500, members: [], questions: [blankQ('What do you love?', true), blankQ('Sizes or colours?'), blankQ('Anything to avoid?', true), blankQ('Link to a wishlist')] };
let P = {};
function route() {
  clearInterval(route.poll); const [, k, a] = location.hash.split('/');
  if (k === 'new') return wiz(+a || 1);
  if (k === 'admin') return dash(a);
  if (k === 'g') return part(a);
  welcome();
}
addEventListener('hashchange', route); route();
document.addEventListener('input', (e) => {
  const t = e.target, d = t.dataset;
  if (d.bind) D[d.bind] = t.value;
  if (d.pin !== undefined) { t.value = t.value.replace(/\D/g, '').slice(0, 4); D.members[d.pin].pin = t.value; }
  if (d.q !== undefined) D.questions[d.q].prompt = t.value;
  if (d.req !== undefined) D.questions[d.req].required = t.checked;
  if (d.qi !== undefined && D.questions[d.qi]) D.questions[d.qi].options[d.oi] = t.value;
});
function readQuestions() {
  $$('[data-q]').forEach((el) => { if (D.questions[el.dataset.q]) D.questions[el.dataset.q].prompt = el.value; });
  $$('[data-oi]').forEach((el) => { const q = D.questions[el.dataset.qi]; if (q) q.options[el.dataset.oi] = el.value; });
}

// ============ ADMIN ============
function welcome() {
  show('red', `<h1 style="margin-top:56px">Time to<br>Secret Santa!</h1><p class="mute" style="color:#f1d9d3;max-width:280px">Pick a date, set a budget and let the draw surprise everyone.</p><div class="grow" style="display:grid;place-items:center">${cottage}</div><div class="swipe"><div class="thumb">›››</div><span>Swipe to get started</span></div>`);
  swipe(() => { location.hash = '#/new/1'; });
}
function wiz(n) {
  const steps = `<div class="steps">${[1, 2, 3, 4].map((i) => `<i class="${i === n ? 'on' : ''}"></i>`).join('')}</div>`;
  const nav = (next, label = 'Next') => `<div class="row" style="margin-top:auto">${n > 1 ? '<button class="rb" style="background:rgba(255,255,255,.14);color:#fff" data-act="back" aria-label="Back">‹</button>' : ''}${pill(label, next)}</div>`;
  A.back = () => { location.hash = '#/new/' + (n - 1); };
  if (n === 1) {
    show('pine', `<h1>Set up your<br>gift exchange</h1><div class="card"><label for="nm">Group name</label><input id="nm" type="text" data-bind="name" value="${esc(D.name)}" placeholder="Design team Santa" maxlength="40"><label for="dt">Exchange date</label><input id="dt" type="date" data-bind="date" value="${esc(D.date)}" min="${new Date().toISOString().slice(0, 10)}"><label>Price cap per gift</label><div class="stepper"><button class="rb" data-act="cap" data-d="-100" aria-label="Decrease">−</button><b id="cap">${rupee(D.cap)}</b><button class="rb b" data-act="cap" data-d="100" aria-label="Increase">+</button></div></div>${nav('s1', 'Add members')}${steps}`);
    A.cap = (b) => { D.cap = Math.max(0, D.cap + +b.dataset.d); $('#cap').textContent = rupee(D.cap); buzz(6); };
    A.s1 = () => D.name.trim() ? (location.hash = '#/new/2') : (shake($('#nm')), $('#nm').focus());
  }
  if (n === 2) {
    const list = () => D.members.map((m, i) => `<div class="li">${av({ name: m.name, color: '#3b5ba5' }, 40)}<div class="grow">${esc(m.name)}</div><button class="x" data-act="rm" data-i="${i}" aria-label="Remove ${esc(m.name)}">×</button></div>`).join('');
    show('pine', `<h1>Who’s playing?</h1><div class="row"><input id="mn" type="text" placeholder="Add a name" maxlength="30" style="flex:1;border-radius:28px;padding:14px 20px"><button class="rb b" data-act="add" aria-label="Add">+</button></div><div id="ml" style="display:flex;flex-direction:column;gap:8px">${list()}</div><p class="mute center" id="cnt"></p>${nav('s2', 'Set PINs')}${steps}`);
    const upd = () => { $('#ml').innerHTML = list(); $('#cnt').textContent = `${D.members.length} people · you need at least 3`; }; upd();
    A.add = () => { const v = $('#mn').value.trim(); if (!v || D.members.some((m) => m.name.toLowerCase() === v.toLowerCase())) return shake($('#mn')); D.members.push({ name: v, pin: '' }); $('#mn').value = ''; buzz(8); upd(); };
    $('#mn').onkeydown = (e) => { if (e.key === 'Enter') A.add(); };
    A.rm = (b) => { D.members.splice(+b.dataset.i, 1); upd(); };
    A.s2 = () => D.members.length >= 3 ? (location.hash = '#/new/3') : shake($('#cnt'));
  }
  if (n === 3) {
    show('pine', `<div class="row sp"><h1>Give everyone<br>a PIN</h1><button class="pill ghost" style="width:auto;height:40px;padding:0 16px;font-size:14px" data-act="auto">Auto-fill</button></div><div style="display:flex;flex-direction:column;gap:8px">${D.members.map((m, i) => `<div class="li">${av({ name: m.name, color: '#2f7d6d' }, 40)}<div class="grow">${esc(m.name)}</div><input type="text" inputmode="numeric" maxlength="4" data-pin="${i}" value="${esc(m.pin)}" placeholder="••••" aria-label="PIN for ${esc(m.name)}"></div>`).join('')}</div><p class="mute center">Everyone picks their own PIN when they join, so you can’t see it after that. Leave blanks and we’ll generate them.</p>${nav('s3', 'Add questions')}${steps}`);
    A.auto = () => { D.members.forEach((m) => { m.pin = String(Math.floor(Math.random() * 10000)).padStart(4, '0'); }); wiz(3); };
    A.s3 = () => { const b = D.members.findIndex((m) => m.pin && m.pin.length !== 4); b >= 0 ? shake($$('.li')[b]) : (location.hash = '#/new/4'); };
  }
  if (n === 4) {
    const list = () => D.questions.map((q, i) => `<div class="qcard">
      <div class="li"><div class="grow"><input class="q" type="text" data-q="${i}" value="${esc(q.prompt)}" placeholder="Question" aria-label="Question ${i + 1}"></div><small style="font-size:11px;text-align:center">Required<br><input class="sw" type="checkbox" data-req="${i}" ${q.required ? 'checked' : ''}></small><button class="x" data-act="rq" data-i="${i}" aria-label="Remove question">×</button></div>
      ${(q.options || []).map((o, j) => `<div class="li"><div class="grow"><input class="q" type="text" data-qi="${i}" data-oi="${j}" value="${esc(o)}" placeholder="Option ${j + 1}" aria-label="Option ${j + 1} for question ${i + 1}"></div><button class="x" data-act="ro" data-i="${i}" data-j="${j}" aria-label="Remove option">×</button></div>`).join('')}
      ${q.allowOther ? `<div class="li"><div class="grow">Something else</div><button class="x" data-act="xo" data-i="${i}" aria-label="Remove something else">×</button></div>` : ''}
      <div class="row"><button class="pill ghost" style="height:44px;font-size:14px;border:2px dashed rgba(255,255,255,.4);background:none" data-act="ao" data-i="${i}">+ Option</button>${q.allowOther ? '' : `<button class="pill ghost" style="height:44px;font-size:14px;background:none" data-act="ae" data-i="${i}">+ Something else</button>`}</div>
    </div>`).join('');
    const paint = () => { $('#ql').innerHTML = list(); };
    show('pine', `<h1>Ask a few<br>questions</h1><p class="mute">Add options, and a “Something else” field when people should be able to type their own answer.</p><div id="ql" style="display:flex;flex-direction:column;gap:10px">${list()}</div><button class="pill ghost" style="border:2px dashed rgba(255,255,255,.4);background:none" data-act="aq">+ Add your own question</button>${nav('s4', 'Review')}${steps}`);
    A.aq = () => { readQuestions(); D.questions.push(blankQ()); paint(); $$('.q').pop()?.focus(); };
    A.rq = (b) => { readQuestions(); D.questions.splice(+b.dataset.i, 1); paint(); };
    A.ao = (b) => { readQuestions(); const i = b.dataset.i; D.questions[+i].options.push(''); paint(); $$(`[data-qi="${i}"]`).pop()?.focus(); };
    A.ro = (b) => { readQuestions(); D.questions[+b.dataset.i].options.splice(+b.dataset.j, 1); paint(); };
    A.ae = (b) => { readQuestions(); D.questions[+b.dataset.i].allowOther = true; paint(); };
    A.xo = (b) => { readQuestions(); D.questions[+b.dataset.i].allowOther = false; paint(); };
    A.s4 = () => {
      readQuestions();
      D.questions = D.questions.filter((q) => q.prompt.trim()).map((q) => ({ ...q, options: q.options.map((o) => o.trim()).filter(Boolean) }));
      review();
    };
  }
}
function review() {
  show('red', `<h1 style="margin-top:20px">Ready to share</h1><div class="card"><h2 style="font-size:24px">${esc(D.name)}</h2><div class="row" style="flex-wrap:wrap;gap:8px"><span class="chip">${fmtDate(D.date)}</span><span class="chip">${rupee(D.cap)} cap</span><span class="chip">${D.members.length} people</span><span class="chip">${D.questions.length} questions</span></div></div><p class="mute" style="color:#f1d9d3">Next you’ll get the group link and each person’s starting PIN, ready to send.</p><div class="swipe"><div class="thumb">›››</div><span>Swipe to create</span></div>`);
  swipe(async () => {
    try {
      const r = await api('/groups', { method: 'POST', body: { name: D.name, date: D.date, cap: D.cap, members: D.members, questions: D.questions } });
      localStorage.setItem('a:' + r.slug, r.adminToken); localStorage.setItem('last-admin', r.slug); shareScreen(r);
    } catch (e) { toast(e.message); setTimeout(review, 300); }
  });
}
function shareScreen({ slug, pins }) {
  const url = location.origin + '/#/g/' + slug, msg = (p) => `Hi ${p.name}! Join our Secret Santa “${D.name}”. Your PIN is ${p.pin}. You’ll set your own after you sign in.`;
  show('red', `<h1>Group created!</h1><div class="card"><label>Group link</label><div class="row"><div class="grow chip" style="padding:12px 14px;overflow:hidden;text-overflow:ellipsis">${esc(url)}</div><button class="pill dark" style="width:auto;height:40px;padding:0 16px;font-size:14px" data-act="cl">Copy</button></div></div><div style="display:flex;flex-direction:column;gap:8px">${pins.map((p, i) => `<div class="li">${av({ name: p.name, color: '#2f7d6d' }, 40)}<div class="grow">${esc(p.name)}<small>PIN ${esc(p.pin)}</small></div><button class="chip" style="border:0" data-act="sp" data-i="${i}">Send</button></div>`).join('')}</div>${pill('Share link', 'sl')}${pill('Open dashboard', 'od', 'ghost')}`);
  A.cl = () => copy(url, 'Link copied'); A.sl = () => share(`Join our Secret Santa “${D.name}”!`, url);
  A.sp = (b) => share(msg(pins[+b.dataset.i]), url); A.od = () => { location.hash = '#/admin/' + slug; };
}
async function dash(slug) {
  if (!localStorage.getItem('a:' + slug)) return show('cocoa', `<h1>Organiser only</h1><p class="mute">Open this page on the device where you created the group.</p>`);
  let last = '';
  const load = async () => {
    let d; try { d = await api('/admin/' + slug, { role: 'a', slug }); } catch (e) { return toast(e.message); }
    const j = JSON.stringify(d); if (j === last || $('#sheet').classList.contains('on')) return; last = j;
    const done = d.members.filter((m) => m.done).length, all = d.members.length, left = all - done, drawn = d.status === 'drawn', url = location.origin + '/#/g/' + slug;
    show('pine', `<div class="row sp"><div><p class="mute">${fmtDate(d.date)} · ${rupee(d.cap)} cap</p><h1 style="font-size:30px">${esc(d.name)}</h1></div><div class="ring" style="--p:${all ? done / all * 100 : 0}"><b>${done}/${all}</b></div></div>${tree(d.members)}
    <div style="display:flex;flex-direction:column;gap:8px">${d.members.map((m) => `<div class="li">${av(m, 40)}<div class="grow">${esc(m.name)}<small>${m.done ? 'Ready' : m.joined ? 'Answering questions' : 'Not joined yet'}</small></div><button class="x" data-act="mm" data-id="${m.id}" data-n="${esc(m.name)}" aria-label="Options for ${esc(m.name)}">⋯</button></div>`).join('')}</div>
    <p class="mute center">${drawn ? 'Names are drawn. Everyone can open their gift.' : left ? `${left} ${left === 1 ? 'person' : 'people'} still to go` : 'Everyone is ready!'}</p>
    <div class="row">${drawn ? pill('Redraw', 'redraw', 'ghost') : pill('Remind', 'remind', 'ghost')}${drawn ? '' : pill('Draw names', 'draw', 'berry', left || all < 3 ? 'disabled' : '')}</div>${!drawn && left && done >= 3 ? '<button class="x" style="width:auto;color:#bfd8cc;font-size:15px;font-weight:800" data-act="skip">Draw without the rest</button>' : ''}`);
    A.remind = () => share(`Don’t forget to finish your Secret Santa answers for “${d.name}”!`, url);
    const run = async (body, msg) => { try { await api('/admin/' + slug + '/draw', { method: 'POST', role: 'a', slug, body }); confetti(); toast(msg); last = ''; load(); } catch (e) { toast(e.message); } };
    A.draw = () => ask('Draw names now?', 'Draw', () => run({}, 'Names drawn!'));
    A.skip = () => ask(`Draw without the ${left} who aren’t ready? They’ll be removed.`, 'Draw', () => run({ skipIncomplete: true }, 'Names drawn!'));
    A.redraw = () => ask('Redraw? Everyone’s match changes.', 'Redraw', () => run({ redraw: true }, 'Redrawn'));
    A.mm = (b) => { const id = b.dataset.id, n = b.dataset.n; sheet(`<h2>${esc(n)}</h2><button class="pill dark" id="rp">Reset PIN</button><button class="pill ghost" style="color:#b3342a;background:#e9dedb" id="dm">Remove from group</button><button class="pill ghost" style="color:#2a1c18;background:#e9dedb" data-act="close">Close</button>`);
      $('#rp').onclick = async () => { try { const r = await api('/admin/' + slug + '/reset-pin', { method: 'POST', role: 'a', slug, body: { memberId: id } }); sheet(`<h2>New PIN for ${esc(n)}</h2><div class="center" style="font-size:44px;font-weight:800;letter-spacing:10px">${r.pin}</div><p class="center" style="color:#6f5d55">They’ll choose their own after signing in. You can’t see their answers or who they got.</p><button class="pill dark" data-act="close">Done</button>`); last = ''; } catch (e) { toast(e.message); } };
      $('#dm').onclick = async () => { try { await api('/admin/' + slug + '/members/' + id, { method: 'DELETE', role: 'a', slug }); A.close(); last = ''; load(); } catch (e) { toast(e.message); A.close(); } }; };
  };
  await load(); route.poll = setInterval(load, 6000);
}

// ============ PARTICIPANT ============
async function part(slug) {
  P = { slug, qi: 0 };
  try { P.g = await api('/g/' + slug); } catch { return show('cocoa', `<div class="grow" style="display:grid;place-items:center"><div class="av" style="--s:110px;background:#ffffff1a;color:#ffb4aa">?</div></div><h1 class="center">We can’t find this group</h1><p class="mute center">The link may be old or mistyped. Ask the person who invited you to send it again.</p><div class="grow"></div>`); }
  if (localStorage.getItem('m:' + slug)) { try { return await enter(); } catch { localStorage.removeItem('m:' + slug); } }
  show('cocoa', `<div style="margin-top:30px">${gift(190)}</div><h1 class="center">You’re invited!</h1><p class="center" style="font-size:22px;font-weight:800">${esc(P.g.name)}</p><div class="row" style="gap:10px">${[[fmtDate(P.g.date).replace(/^\w+, /, ''), 'Exchange'], [rupee(P.g.cap), 'Price cap'], [P.g.members.length, 'People']].map(([a, b]) => `<div class="glass center grow"><b style="font-size:20px">${esc(a)}</b><p class="mute" style="font-size:13px;color:#e6d3cd">${b}</p></div>`).join('')}</div><p class="mute center" style="color:#e6d3cd">Join with the PIN your organiser sent you.</p><div class="grow"></div>${pill('Join the group', 'pick')}`);
  A.pick = pickName;
}
function pickName() {
  show('cocoa', `<h1 style="margin-top:20px">Who are you?</h1><div class="glass"><b>${esc(P.g.name)}</b><p class="mute" style="color:#e6d3cd">Gifts up to ${rupee(P.g.cap)} · ${fmtDate(P.g.date)}</p></div><div class="grid">${P.g.members.map((m) => `<button class="pick" data-act="sel" data-id="${m.id}" data-n="${esc(m.name)}">${av(m, 84)}${m.joined ? '<span class="ck">✓</span>' : ''}${esc(m.name)}</button>`).join('')}</div><div class="grow"></div>${pill('Pick a name', 'go', 'berry', 'disabled id="go"')}`);
  A.sel = (b) => { $$('.pick').forEach((x) => x.classList.toggle('sel', x === b)); P.me = { id: b.dataset.id, name: b.dataset.n }; const g = $('#go'); g.disabled = false; g.textContent = `I’m ${P.me.name}`; buzz(8); };
  A.go = () => pinScreen();
}
function pad(title, sub, onDone, extra = '') {
  P.buf = ''; P.onDone = onDone; P.lock = 0;
  const keys = [...'123456789', '', '0', '⌫'].map((k) => k ? `<button data-act="key" data-k="${k}" aria-label="${k === '⌫' ? 'Delete' : k}">${k}</button>` : '<i></i>').join('');
  show('pine', `<div class="center" style="margin-top:24px">${P.me ? av({ ...P.me, color: '#2f7d6d' }, 80) : ''}</div><h1 class="center" style="font-size:28px">${title}</h1><p class="mute center" id="pmsg">${sub}</p><div class="dots" id="dots"><i></i><i></i><i></i><i></i></div><div class="pad">${keys}</div><div class="grow"></div>${extra}`);
}
A.key = async (b) => {
  if (P.busy || Date.now() < P.lock) return; const k = b.dataset.k; buzz(6);
  if (k === '⌫') P.buf = P.buf.slice(0, -1); else if (P.buf.length < 4) P.buf += k;
  $$('#dots i').forEach((d, i) => d.classList.toggle('on', i < P.buf.length));
  if (P.buf.length < 4) return;
  P.busy = true;
  try { await P.onDone(P.buf); } catch (e) {
    const d = $('#dots'); if (!d) return; shake(d); d.classList.add('shake');
    $('#pmsg').textContent = e.retryIn ? `Too many tries. Wait ${e.retryIn}s.` : e.triesLeft != null ? `${e.message}. ${e.triesLeft} ${e.triesLeft === 1 ? 'try' : 'tries'} left.` : e.message;
    $('#pmsg').style.color = '#ffb4aa'; if (e.retryIn) P.lock = Date.now() + e.retryIn * 1000;
    setTimeout(() => { P.buf = ''; $$('#dots i').forEach((x) => x.classList.remove('on')); d.classList.remove('shake'); }, 500);
  } finally { P.busy = false; }
};
function pinScreen() {
  pad(`Hi ${esc(P.me.name)}`, 'Enter the PIN your organiser sent you', async (pin) => {
    const r = await api(`/g/${P.slug}/login`, { method: 'POST', body: { memberId: P.me.id, pin } });
    localStorage.setItem('m:' + P.slug, r.token); P.pin0 = pin;
    r.mustSetPin ? setPin(r.wasReset) : enter();
  }, '<p class="mute center">Forgot your PIN? Ask your organiser</p>');
}
function setPin(wasReset) {
  const ask1 = () => pad('Make it yours', (wasReset ? 'Your organiser reset your PIN. ' : '') + 'Choose a new PIN. After this, not even the organiser can open your account.', (p1) => { P.n1 = p1; ask2(); });
  const ask2 = () => pad('Confirm your PIN', 'Enter it once more', async (p2) => {
    if (p2 !== P.n1) { setTimeout(ask1, 700); throw new Error('Those didn’t match. Start again'); }
    await api('/me/pin', { method: 'POST', role: 'm', slug: P.slug, body: { pin: p2 } }); buzz(25); enter();
  });
  ask1();
}
async function enter() {
  const d = await api('/me', { role: 'm', slug: P.slug }); P.d = d; P.ans = d.answers; P.pick = {};
  if (d.me.mustSetPin) { P.me = d.me; return setPin(false); }
  if (d.group.status === 'drawn') return d.me.revealed ? giftee() : reveal();
  d.answered ? waiting() : quiz(0);
}
function captureAnswer() {
  const el = $('#qa'); if (!el) return;
  const q = P.d.questions[P.qi];
  const choices = q.options || [];
  if (choices.length || q.allowOther) { if (P.pick[q.id] === '__other__') P.ans[q.id] = el.value; }
  else P.ans[q.id] = el.value;
}
function quiz(i) {
  const qs = P.d.questions; if (!qs.length) return waiting(); P.qi = i; P.pick = P.pick || {};
  const q = qs[i], last = i === qs.length - 1, choices = q.options || [], other = !!q.allowOther, saved = P.ans[q.id] || '';
  if (P.pick[q.id] === undefined) P.pick[q.id] = choices.includes(saved) ? saved : (other && saved ? '__other__' : '');
  const picked = P.pick[q.id];
  const typed = choices.includes(saved) ? '' : saved;
  const field = (!choices.length && !other)
    ? `<textarea id="qa" placeholder="Type your answer">${esc(saved)}</textarea>`
    : (picked === '__other__' ? `<input id="qa" type="text" placeholder="Type your answer" value="${esc(typed)}">` : '');
  const opts = (choices.length || other)
    ? `<div class="opts" id="opts">${choices.map((o, j) => `<button type="button" class="opt${picked === o ? ' sel' : ''}" data-act="opt" data-j="${j}">${esc(o)}</button>`).join('')}${other ? `<button type="button" class="opt${picked === '__other__' ? ' sel' : ''}" data-act="opt" data-j="other">Something else</button>` : ''}${field}</div>`
    : field;
  show('pine', `<div class="bar" style="margin-top:8px"><i style="width:${(i + 1) / qs.length * 100}%"></i></div><p class="mute">Question ${i + 1} of ${qs.length}</p><h1>${esc(q.prompt)}</h1><div class="card"><label>${q.required ? 'Required' : 'Optional'} · ${esc(P.d.group.name)} · gifts up to ${rupee(P.d.group.cap)}</label>${opts}</div><div class="grow"></div><div class="row">${i ? '<button class="rb" style="background:rgba(255,255,255,.14);color:#fff" data-act="qb" aria-label="Previous">‹</button>' : ''}${pill(last ? 'Done' : 'Next', 'qn')}</div>`);
  A.opt = (b) => {
    const v = b.dataset.j === 'other' ? '__other__' : choices[+b.dataset.j];
    P.pick[q.id] = v;
    P.ans[q.id] = v === '__other__' ? (choices.includes(saved) ? '' : saved) : v;
    quiz(i);
  };
  A.qb = () => { captureAnswer(); quiz(i - 1); };
  A.qn = async () => {
    captureAnswer();
    const v = (P.ans[q.id] || '').trim();
    if (q.required && !v) return shake($('#qa') || $('#opts'));
    P.ans[q.id] = v;
    try { await api('/me/answers', { method: 'PUT', role: 'm', slug: P.slug, body: { answers: { [q.id]: v } } }); } catch (e) { return toast(e.message); }
    buzz(10); last ? (confetti(), waiting()) : quiz(i + 1);
  };
}
async function waiting() {
  const draw = async () => { try { const d = await api('/me', { role: 'm', slug: P.slug }); P.d = d; if (d.group.status === 'drawn') { clearInterval(route.poll); d.me.revealed ? giftee() : reveal(); return true; } return d; } catch { } };
  const d = (await draw()); if (d === true) return;
  const paint = (d) => { const left = d.members.filter((m) => !m.done).length; show('pine', `<h1 style="margin-top:20px">You’re all set, ${esc(d.me.name)}</h1><p class="mute">${left ? `${left} more to go. We’ll show your gift as soon as the names are drawn.` : 'Everyone’s ready. Waiting for the organiser to draw.'}</p>${tree(d.members)}<div class="grow"></div>${pill('Edit my answers', 'ea', 'ghost')}`); A.ea = () => quiz(0); };
  paint(d); let sig = JSON.stringify(d.members);
  route.poll = setInterval(async () => { const n = await draw(); if (n && n !== true && JSON.stringify(n.members) !== sig) { sig = JSON.stringify(n.members); paint(n); } }, 5000);
}
function reveal() {
  show('red', `<h1 style="margin-top:20px">Your gift is ready</h1><p class="mute" style="color:#f1d9d3">Press and hold to find out who you’re getting.</p><div class="grow" style="display:grid;place-items:center">${gift(280)}</div><div class="hold" id="hold" role="button" aria-label="Press and hold to unwrap" tabindex="0"><b>Hold to<br>unwrap</b></div><div style="height:40px"></div>`);
  const h = $('#hold'); let t, buzzer;
  const stop = () => { clearTimeout(t); clearInterval(buzzer); app.classList.remove('holding'); };
  h.onpointerdown = () => { app.classList.add('holding'); buzzer = setInterval(() => buzz(10), 200); t = setTimeout(async () => { stop(); buzz([30, 30, 60]); confetti(); try { await api('/me/reveal', { method: 'POST', role: 'm', slug: P.slug }); } catch {} setTimeout(giftee, 900); }, 1300); };
  h.onpointerup = h.onpointerleave = h.onpointercancel = stop;
  h.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { confetti(); giftee(); } };
}
async function giftee() {
  let g; try { g = await api('/me/giftee', { role: 'm', slug: P.slug }); } catch (e) { toast(e.message); return waiting(); }
  const days = g.date ? Math.ceil((new Date(g.date + 'T00:00') - Date.now()) / 864e5) : null, cs = ['#b3342a', '#2f7d6d', '#3b5ba5', '#7a3b6e'], key = `bought:${P.slug}`, bought = localStorage.getItem(key);
  show('light', `<div class="hero"><h1>That’s who<br>you got!</h1>${av({ name: g.name, color: '#2f7d6d' }, 84)}<b style="font-size:22px">${esc(g.name)}</b>${days != null ? `<span class="chip" style="background:rgba(255,255,255,.2);color:#fff">${days > 0 ? days + ' days to go' : days === 0 ? 'Gift day is today!' : 'Gift day has passed'}</span>` : ''}</div><div class="row sp"><h2>${esc(g.name)}’s wish list</h2><span class="chip">Up to ${rupee(g.cap)}</span></div>${g.answers.map((a, i) => `<div class="wish" style="--c:${cs[i % 4]};animation-delay:${i * .08}s"><small>${esc(a.prompt)}</small><b>${esc(a.body) || '<span style="color:#6f5d55;font-weight:600">Not answered yet</span>'}</b></div>`).join('')}<div class="grow"></div>${pill(bought ? '✓ Marked as bought' : 'Mark as bought', 'bought', 'dark')}`);
  A.bought = (b) => { const on = !localStorage.getItem(key); on ? localStorage.setItem(key, '1') : localStorage.removeItem(key); b.textContent = on ? '✓ Marked as bought' : 'Mark as bought'; if (on) confetti(); buzz(15); };
}
