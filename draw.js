import crypto from 'node:crypto';
// Random assignment where nobody gets themselves and excluded pairs are never matched.
export function derange(ids, exclusions = []) {
  const ex = new Set();
  for (const [a, b] of exclusions) { ex.add(a + '|' + b); ex.add(b + '|' + a); }
  for (let t = 0; t < 3000; t++) {
    const p = [...ids];
    for (let i = p.length - 1; i > 0; i--) {
      const j = crypto.randomInt(i + 1);
      [p[i], p[j]] = [p[j], p[i]];
    }
    if (p.every((r, i) => r !== ids[i] && !ex.has(ids[i] + '|' + r))) return p;
  }
  return null;
}
