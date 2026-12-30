// Explicitly simulated aggregate star counts. Never insert this fixture into the live database.
import { models, scenarios } from './catalog.ts';
import type { Review, Use } from './catalog.ts';
import type { Bucket } from './scoring.ts';

// Illustrative score, total, recent movement, recommendation and strongest categories.
const examples: [number, number, number, number, Use[], Use][] = [
  [9.26, 12846, 0.39, 96, ['code', 'writing'], 'work'],
  [9.08, 18532, 0.22, 94, ['agent', 'work'], 'writing'],
  [8.91, 9672, -0.21, 91, ['research', 'study'], 'code'],
  [8.82, 15208, 0.5, 93, ['study', 'code'], 'agent'],
  [8.63, 7325, 0.3, 89, ['research', 'writing'], 'chat'],
  [8.52, 6318, -0.28, 87, ['work', 'creative'], 'research'],
  [8.48, 8635, 0.11, 88, ['code', 'agent'], 'chat'],
  [8.39, 14773, -0.32, 84, ['work', 'research'], 'creative'],
  [8.32, 4110, 0.46, 86, ['code', 'agent'], 'writing'],
  [8.16, 5346, -0.14, 80, ['chat', 'creative'], 'work'],
  [8.07, 3826, 0.35, 82, ['writing', 'creative'], 'research'],
  [8.01, 6984, 0.13, 85, ['chat', 'study'], 'agent'],
  [7.96, 9271, -0.36, 81, ['writing', 'code'], 'study'],
  [7.85, 4965, 0.25, 87, ['chat', 'work'], 'creative'],
  [7.79, 6258, 0.22, 79, ['code', 'agent'], 'writing'],
  [7.64, 4403, 0.17, 81, ['chat', 'creative'], 'code'],
  [7.61, 3726, -0.21, 76, ['writing', 'research'], 'chat'],
  [7.49, 3128, 0.22, 75, ['study', 'work'], 'agent'],
  [7.43, 2554, -0.31, 72, ['code', 'work'], 'research'],
  [7.32, 8436, -0.53, 71, ['study', 'research'], 'agent'],
  [7.19, 5239, 0.34, 74, ['code', 'study'], 'creative'],
  [7.13, 1792, -0.19, 68, ['chat', 'work'], 'agent'],
  [6.98, 2418, -0.43, 72, ['study', 'chat'], 'agent'],
  [6.85, 1440, 0.28, 66, ['work', 'code'], 'creative'],
];
const noise = (i: number) => {
  const x = Math.sin(i * 791.59 + 1) * 1924.138;
  return x - Math.floor(x);
};
export function simulatedCounts(today: number): Bucket[] {
  const out: Bucket[] = [];
  models.forEach((model, i) => {
    const sample =
      examples[i] ??
      (
        {
          'claude-opus-5-6': [9.19, 2840, 0.2, 95, ['code', 'writing'], 'chat'],
          'gpt-6-3-astra': [9.14, 4906, 0.4, 95, ['work', 'agent'], 'chat'],
          'gemini-4-neon': [8.98, 3690, 0.26, 92, ['research', 'study'], 'writing'],
          'kimi-k3-2-flash': [8.86, 1292, 0.2, 90, ['research', 'work'], 'code'],
          'deepseek-v4-1-flash': [8.96, 5980, 0.3, 92, ['code', 'study'], 'creative'],
        } as Record<string, (typeof examples)[number]>
      )[model.id];
    if (!sample) return;
    const [base, n, move, rec, best, weak] = sample;
    const span = model.created
      ? Math.max(1, Math.min(31, today - Math.floor(model.created / 86400) + 1))
      : 31;
    const weights = scenarios
      .slice(1)
      .map((s, j) => 0.65 + noise(i * 20 + j) * 0.5 + (best.includes(s as Use) ? 0.4 : 0));
    const total = weights.reduce((a, b) => a + b, 0);
    let fraction = 0,
      allocated = 0;
    weights.forEach((w, index) => {
      const scenario = scenarios[index + 1] as Use;
      const boost = best.includes(scenario) ? 0.45 : weak === scenario ? -0.61 : -0.14;
      // Thirty daily buckets plus a single older cohort.
      for (let d = 0; d < span; d++) {
        const key = i * 400 + index * 36 + d;
        fraction += ((span < 31 ? 1 / span : d === 30 ? 0.55 : 0.015) * w) / total;
        const count = Math.round(n * fraction) - allocated;
        allocated += count;
        const change =
          d === 30
            ? 0
            : (move * (14.5 - d)) / 23 + 0.16 * (noise(47 * i + d) - 0.5) + 0.07 * Math.sin(i * 3 + d);
        const score = Math.min(9.83, base + boost + change);
        const loss = (10 - score) / 2;
        const probs = [loss * 0.046, loss * 0.063, loss * 0.116, loss * 0.395];
        let left = noise(key),
          used = 0;
        const counts = probs.map((p) => {
          left += p * count;
          const k = Math.min(count - used, Math.floor(left));
          used += k;
          left -= k;
          return k;
        });
        counts.push(count - used);
        const yes = Math.min(
          count,
          Math.floor((count * (rec + boost * 8 + change * 6)) / 100 + noise(key + 801)),
        );
        out.push({ model: model.id, scenario, day: today - d, counts, yes });
      }
    });
  });
  return out;
}

// Example copy is independent of the simulated counts and is never counted as a vote.
type Comment = [number, number, string, number, Use, string, string];
const copy: Comment[] = [
  [
    0,
    3,
    '林间风',
    5,
    'code',
    '把一个写了两年的老项目丢给它重构，居然先问我哪些接口不能动。这一点太加分了。',
    'I handed it a two-year-old project to refactor. First thing it asked was which interfaces had to stay put. That earned some serious credit.',
  ],
  [
    2,
    18,
    '小满同学',
    4,
    'research',
    '一口气读完十几篇论文，做对照表很省心。引用的页码偶尔会错，还是得自己核一遍。',
    'It read a dozen papers in one go and saved me a lot of work on the comparison table. I still double-check the page numbers.',
  ],
  [
    1,
    42,
    '像素打工人',
    5,
    'work',
    '临开会前扔给它一堆乱七八糟的周报，十分钟就把三个组的进度理清楚了。',
    'I gave it a pile of messy weekly reports before a meeting. Ten minutes later I had a clear view of all three teams.',
  ],
  [
    3,
    86,
    '北岛以北',
    4,
    'study',
    '我卡在证明的第三步，让它只给提示。这次真的忍住了，没把答案直接甩出来。',
    'I was stuck on the third step of a proof and asked for a hint. This time it actually held back the answer.',
  ],
  [
    4,
    155,
    '半颗青柠',
    4,
    'writing',
    '拿它校对了三章小说，前后两次出现的配角名字写岔了都能揪出来。',
    'It caught a side character whose name I had spelled two different ways across three chapters.',
  ],
  [
    5,
    260,
    'Ada',
    4,
    'creative',
    '列分镜的时候很会给意外的视角，旁白我一般还会重写一遍。',
    'I get surprising camera angles for storyboards. I usually rewrite the voiceover.',
  ],
  [
    1,
    524,
    '一只蓝鲸',
    3,
    'writing',
    '改句子挺顺，改整篇就容易把我喜欢的细节删掉。现在都按段来。',
    'Good at polishing a sentence, but it cuts details I like from longer pieces. I work paragraph by paragraph now.',
  ],
  [
    0,
    625,
    '阿洛',
    4,
    'agent',
    '让它迁移测试脚本，会先跑一遍旧测试留底。遇到依赖冲突还是得接手。',
    'It ran the old tests as a baseline before porting my scripts. I still had to step in for dependency conflicts.',
  ],
  [
    6,
    940,
    '橘子汽水',
    5,
    'code',
    '帮我查了一个很难复现的滚动卡顿，还顺手给了一个最小复现。',
    'Tracked down a scrolling issue that was hard to reproduce and gave me a minimal test case.',
  ],
  [
    7,
    1520,
    '远山',
    4,
    'work',
    '提取发票字段很快，不过碰到跨年的日期最好再看一下。',
    'Very quick to extract invoice fields. I check dates around the new year by hand.',
  ],
  [
    2,
    1890,
    'Qi',
    5,
    'study',
    '用一张图讲清楚了我一直弄混的两个概念，考前救急很有用。',
    'It explained two concepts I kept confusing with one diagram. Great for last-minute revision.',
  ],
  [
    8,
    2430,
    '纸飞机',
    4,
    'code',
    '写工具函数够用了，命名习惯需要先跟它约定好。',
    'Enough for my utility functions. It helps to agree on naming conventions first.',
  ],
  [
    9,
    3460,
    '松鼠',
    3,
    'chat',
    '聊旅行灵感很有趣，真要订票就得另查时刻表了。',
    'Fun for trip ideas. I check the timetables elsewhere before booking.',
  ],
];
export function sampleReviews(now: number): Review[] {
  return copy.map(([index, minutes, nickname, stars, scenario, body, en], i) => ({
    id: 'sample-' + i,
    model_id: models[index].id,
    nickname,
    stars,
    scenario,
    body,
    updated_at: new Date(now - minutes * 60000).toISOString(),
    paid: i % 3 !== 1,
    channel: i % 2,
    duration: (i % 3) + 1,
    recommend: stars >= 4,
    mine: false,
    example: { en, avatar: i % 6 },
  }));
}
