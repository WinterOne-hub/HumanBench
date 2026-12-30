import { models, archived } from './catalog.ts';
import type { Model, Review, Scenario, Use } from './catalog.ts';

export const DAY = 86_400_000;
export const priorWeight = 20;
export const dayOf = (time: number) => Math.floor(time / DAY);
export type Bucket = { day: number; model: string; scenario: Use; counts: number[]; yes: number };
export type Range = 0 | 7 | 30;
export type Point = number | null;
export type Stats = {
  model: Model;
  score: Point;
  mean: Point;
  total: number;
  counts: number[];
  percent: Point;
  trend: Point[];
  delta: Point;
  recent: Point;
  week: Point;
};
export function ballots(reviews: Review[]): Bucket[] {
  return reviews
    .filter((r) => !r.example)
    .map((r) => ({
      model: r.model_id,
      scenario: r.scenario,
      day: dayOf(Date.parse(r.updated_at)),
      counts: [1, 2, 3, 4, 5].map((star) => Number(r.stars === star)),
      yes: Number(r.recommend),
    }));
}
export function weighted(sum: number, count: number, prior: number): Point {
  return count ? (sum + prior * priorWeight) / (count + priorWeight) : null;
}
const slot = () => ({ sum: 0, n: 0 });
const mean = ({ sum, n }: ReturnType<typeof slot>) => (n ? sum / n : null);
function average(days: ReturnType<typeof slot>[]) {
  return mean(days.reduce((a, b) => ({ sum: a.sum + b.sum, n: a.n + b.n }), slot()));
}
// All windows use calendar days in UTC. Empty days are gaps, never zeros.
export function summarize(
  data: Bucket[],
  today: number,
  scenario: Scenario = 'all',
  range: Range = 0,
): Stats[] {
  const rows = new Map(
    models.map((m) => [
      m.id,
      {
        ...slot(),
        counts: [0, 0, 0, 0, 0],
        yes: 0,
        days: Array.from({ length: 30 }, slot),
      },
    ]),
  );
  const prior = slot();
  for (const b of data) {
    if (scenario !== 'all' && scenario !== b.scenario) continue;
    const row = rows.get(b.model);
    const age = today - b.day;
    if (!row || archived.has(b.model) || age < 0) continue;
    let n = 0,
      sum = 0;
    for (let i = 0; i < 5; i++) {
      n += b.counts[i];
      sum += 2 * (i + 1) * b.counts[i];
    }
    if (age < 30) {
      const day = row.days[29 - age];
      day.n += n;
      day.sum += sum;
    }
    if (range && age >= range) continue;
    row.n += n;
    row.sum += sum;
    row.yes += b.yes;
    prior.sum += sum;
    prior.n += n;
    b.counts.forEach((v, i) => {
      row.counts[i] += v;
    });
  }
  return models.map((model) => {
    const r = rows.get(model.id)!;
    const week = average(r.days.slice(-7)),
      start = average(r.days.slice(0, 7));
    return {
      model,
      score: weighted(r.sum, r.n, mean(prior) ?? 0),
      mean: mean(r),
      total: r.n,
      counts: r.counts,
      percent: r.n ? Math.round((r.yes * 100) / r.n) : null,
      trend: r.days.map(mean),
      delta: week === null || start === null ? null : Math.round((week - start) * 10) / 10,
      recent: average(r.days),
      week,
    };
  });
}
export type Sort = 'score' | 'total' | 'percent' | 'delta';
export function ranked(rows: Stats[], sort: Sort = 'score', desc = true) {
  return [...rows].sort((a, b) => {
    const x = a[sort],
      y = b[sort];
    if (x === null || y === null) return Number(x === null) - Number(y === null);
    return (desc ? y - x : x - y) || b.total - a.total;
  });
}
export function fmt(value: Point) {
  return value === null ? '—' : value.toFixed(1);
}
export function pct(value: Point) {
  return value === null ? '—' : value + '%';
}
