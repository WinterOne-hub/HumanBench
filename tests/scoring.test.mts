import { test } from 'node:test';
import assert from 'node:assert/strict';
import { models, scenarios, findModels } from '../lib/catalog.ts';
import { simulatedCounts, sampleReviews } from '../lib/demo.ts';
import { ballots, dayOf, ranked, summarize, weighted, type Bucket } from '../lib/scoring.ts';
const today = dayOf(Date.parse('2026-12-30T13:00:00Z'));
const counts: Bucket[] = [
  { day: today - 29, model: models[0].id, scenario: 'code', counts: [0, 1, 0, 0, 0], yes: 0 },
  { day: today - 6, model: models[0].id, scenario: 'code', counts: [0, 0, 0, 1, 0], yes: 1 },
  { day: today, model: models[0].id, scenario: 'work', counts: [0, 0, 0, 0, 2], yes: 2 },
  { day: today - 7, model: models[1].id, scenario: 'work', counts: [0, 0, 1, 0, 0], yes: 0 },
];
test('use-case filters, recommendations and UTC ranges', () => {
  const [row] = summarize(counts, today);
  assert.equal(row.mean, 8);
  assert.equal(row.percent, 75);
  assert.equal(row.total, 4);
  assert.equal(row.score, weighted(32, 4, 38 / 5));
  assert.equal(row.trend[0], 4);
  assert.equal(row.trend[1], null);
  assert.equal(row.delta, 5.3);
  const [a, b] = summarize(counts, today, 'all', 7);
  assert.equal(a.total, 3);
  assert.equal(b.total, 0);
  assert.equal(b.score, null);
  assert.equal(a.delta, row.delta);
  const [code] = summarize(counts, today, 'code');
  assert.equal(code.total, 2);
  assert.equal(code.percent, 50);
  assert.equal(code.score, 6);
  assert.equal(code.delta, 4);
  assert.equal(ranked([a, b], 'score', false)[0], a);
});
test('mock comments are never votes and one real review counts exactly once', () => {
  const sample = sampleReviews(Date.now());
  assert.equal(ballots(sample).length, 0);
  const vote = { ...sample[0], example: undefined };
  const first = summarize(ballots([vote]), dayOf(Date.now()))[0];
  assert.equal(first.total, 1);
  assert.equal(first.score, 10);
});
test('scenario aggregates reconcile with the board, all percentages and scores are bounded', () => {
  const data = simulatedCounts(today);
  const all = summarize(data, today);
  const views = scenarios.slice(1).map((s) => summarize(data, today, s));
  all.forEach((row, i) => {
    assert.equal(
      row.total,
      views.reduce((n, r) => n + r[i].total, 0),
    );
    if (!row.total) {
      assert.equal(row.score, null);
      return;
    }
    assert.ok(row.score! >= 2 && row.score! <= 10);
    assert.ok(row.percent! >= 0 && row.percent! <= 100);
    assert.equal(row.trend.length, 30);
  });
  assert.equal(findModels('GPT55')[0].name, 'GPT-5.5');
  assert.equal(findModels('通义')[0].brand, 'qwen');
});
