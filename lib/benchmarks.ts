import { results } from './epoch.ts';
export type Key = keyof typeof results;
export const titles: Record<Key, [string, string, string]> = {
  frontiermath_tiers_1_3_v2: ['FrontierMath', '高阶数学 · Tiers 1–3 v2', 'Advanced math · Tiers 1–3 v2'],
  gpqa_diamond: ['GPQA Diamond', '研究生级科学推理', 'Graduate science reasoning'],
  simpleqa_verified: ['SimpleQA Verified', '事实问答', 'Factual knowledge'],
  otis_mock_aime_2024_2025: ['OTIS Mock AIME', '数学竞赛 · 2024–2025', 'Competition math · 2024–2025'],
  swe_bench_verified: ['SWE-bench Verified', '软件工程 · 修复代码问题', 'Software issue resolution'],
  mirrorcode: ['MirrorCode', '编程 · 复现程序行为', 'Program replication'],
  chess_puzzles: ['Chess Puzzles', '国际象棋战术', 'Chess tactics'],
  mystery_game_puzzles: ['Mystery Game Puzzles', '游戏规则推理', 'Game rule inference'],
};
export const keys = Object.keys(titles) as Key[];
export const scoreText = (num: number) => (num * 100).toFixed(2) + '%';
export function ranks(pairs: [string, number][]) {
  const sorted = [...pairs].sort((a, b) => b[1] - a[1]);
  let rank = 0;
  return new Map(
    sorted.map(([id, val], i) => {
      if (!i || sorted[i - 1][1] !== val) rank = i + 1;
      return [id, rank];
    }),
  );
}
export function benchmark(k: Key, ids: string[]) {
  const runs: Record<string, { score: number; date: string; version: string; run: string }> = results[k];
  const measured = ids.filter((id) => Object.hasOwn(runs, id));
  const order = ranks(measured.map((id) => [id, runs[id].score]));
  return { runs, order };
}
