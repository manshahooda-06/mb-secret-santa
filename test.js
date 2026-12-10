import assert from 'node:assert';
import { derange } from './draw.js';
const ids = ['a', 'b', 'c', 'd', 'e'];
for (let i = 0; i < 200; i++) {
  const p = derange(ids, [['a', 'b']]);
  assert(p && p.every((r, k) => r !== ids[k]), 'no self');
  assert(!(p[0] === 'b' || p[1] === 'a'), 'exclusion respected');
  assert.equal(new Set(p).size, ids.length, 'everyone receives exactly once');
}
assert.equal(derange(['a', 'b'], [['a', 'b']]), null);
console.log('draw tests passed');
