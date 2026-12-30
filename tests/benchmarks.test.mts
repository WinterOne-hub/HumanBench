import test from 'node:test';
import assert from 'node:assert/strict';
import { benchmark, keys, ranks } from '../lib/benchmarks.ts';
import { results } from '../lib/epoch.ts';
import { byId } from '../lib/catalog.ts';
test('tied results share competition ranks, missing models are excluded', () => {
  assert.deepEqual(
    [
      ...ranks([
        ['c', 0],
        ['b', 1],
        ['a', 1],
      ]).values(),
    ],
    [1, 1, 3],
  );
  const { order } = benchmark('frontiermath_tiers_1_3_v2', ['other', 'gpt-5-5']);
  assert.deepEqual([...order], [['gpt-5-5', 1]]);
});
test('all imported results refer to known models and identifiable runs', () => {
  for (const k of keys)
    for (const [id, r] of Object.entries(results[k])) {
      assert.ok(byId[id]);
      assert.ok(r.score >= 0 && r.score <= 1);
      assert.ok(r.run && r.version && Date.parse(r.date));
    }
});
