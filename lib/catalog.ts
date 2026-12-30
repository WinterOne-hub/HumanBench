import { snapshot } from './snapshot.ts';
export const scenarios = [
  'all',
  'code',
  'writing',
  'research',
  'work',
  'study',
  'chat',
  'creative',
  'agent',
] as const;
export type Scenario = (typeof scenarios)[number];
export type Use = Exclude<Scenario, 'all'>;
export const labels = {
  all: ['综合', 'All'],
  code: ['编程', 'Coding'],
  writing: ['写作', 'Writing'],
  research: ['科研', 'Research'],
  work: ['办公', 'Work'],
  study: ['学习', 'Study'],
  chat: ['日常', 'Daily'],
  creative: ['创意', 'Creative'],
  agent: ['智能体', 'Agents'],
};
export const channels = [
  ['官方应用 / 网页', 'Official app / web'],
  ['API', 'API'],
  ['第三方应用', 'Third-party app'],
];
export const durations = [
  ['不到一周', 'Less than a week'],
  ['1 周至 1 个月', '1 week to 1 month'],
  ['1 到 3 个月', '1–3 months'],
  ['3 个月以上', 'Over 3 months'],
];
const companies = {
  tencent: 'Tencent',
  baidu: 'Baidu',
  xiaomi: 'Xiaomi',
  claude: 'Anthropic',
  openai: 'OpenAI',
  gemini: 'Google',
  deepseek: 'DeepSeek',
  kimi: 'Moonshot AI',
  qwen: 'Alibaba',
  grok: 'xAI',
  zhipu: 'Z.ai',
  minimax: 'MiniMax',
  meta: 'Meta',
  mistral: 'Mistral AI',
  doubao: 'ByteDance',
};
export type Brand = keyof typeof companies;
export interface Model {
  id: string;
  brand: Brand;
  name: string;
  provider: string;
  created?: number;
  source?: string;
}
function model(id: string, brand: Brand, name: string): Model {
  return { id, brand, name, provider: companies[brand] };
}

export const models: Model[] = [
  model('claude-opus-4-7', 'claude', 'Claude Opus 4.7'),
  model('gpt-5-5', 'openai', 'GPT-5.5'),
  model('gemini-3-1-pro', 'gemini', 'Gemini 3.1 Pro'),
  model('deepseek-v4-pro', 'deepseek', 'DeepSeek V4 Pro'),
  model('kimi-k2-6', 'kimi', 'Kimi K2.6'),
  model('qwen3-6-plus', 'qwen', 'Qwen3.6 Plus'),
  model('claude-sonnet-4-6', 'claude', 'Claude Sonnet 4.6'),
  model('gpt-5-4', 'openai', 'GPT-5.4'),
  model('glm-5-1', 'zhipu', 'GLM-5.1'),
  model('grok-4-1', 'grok', 'Grok 4.1'),
  model('minimax-m2-7', 'minimax', 'MiniMax M2.7'),
  model('gemini-3-flash', 'gemini', 'Gemini 3 Flash'),
  model('claude-opus-4-6', 'claude', 'Claude Opus 4.6'),
  model('deepseek-v4-flash', 'deepseek', 'DeepSeek V4 Flash'),
  model('gpt-5-3-codex', 'openai', 'GPT-5.3 Codex'),
  model('doubao-seed-2-pro', 'doubao', 'Doubao Seed 2.0 Pro'),
  model('kimi-k2-5', 'kimi', 'Kimi K2.5'),
  model('qwen3-5-plus', 'qwen', 'Qwen3.5 Plus'),
  model('mistral-large-3', 'mistral', 'Mistral Large 3'),
  model('gemini-2-5-pro', 'gemini', 'Gemini 2.5 Pro'),
  model('deepseek-v3-2', 'deepseek', 'DeepSeek V3.2'),
  model('llama-4-maverick', 'meta', 'Llama 4 Maverick'),
  model('gpt-5-mini', 'openai', 'GPT-5 mini'),
  model('glm-4-7', 'zhipu', 'GLM-4.7'),
];
export const byId: Record<string, Model> = Object.fromEntries(models.map((m) => [m.id, m]));
export const archived = new Set<string>();
export function register(items: Omit<Model, 'provider'>[]) {
  for (const item of items)
    if (!Object.hasOwn(byId, item.id) && Object.hasOwn(companies, item.brand)) {
      const m = { ...item, provider: companies[item.brand] };
      models.push(m);
      byId[m.id] = m;
    }
}
register([...snapshot]);
export function findModels(term: string) {
  const norm = (s: string) =>
    s
      .normalize('NFKC')
      .toLowerCase()
      .replace(/[^a-z0-9\u4e00-\u9fff]/g, '');
  const aliases: Partial<Record<Brand, string>> = {
    openai: 'ChatGPT',
    deepseek: '深度求索',
    kimi: '月之暗面',
    qwen: '通义千问阿里',
    doubao: '豆包字节',
    zhipu: '智谱',
    gemini: '谷歌 双子座',
    claude: '克劳德',
    baidu: '百度 文心',
    xiaomi: '小米',
    tencent: '腾讯 混元',
    grok: '格罗克',
    minimax: '海螺',
  };
  const parts = term.trim().split(/\s+/).map(norm).filter(Boolean);
  const target = norm(term);
  const active = models.filter((m) => !archived.has(m.id));
  if (!target) return active;
  return active
    .flatMap((m) => {
      const name = norm(m.name);
      const haystack = norm([m.name, m.provider, m.id, m.source, m.brand, aliases[m.brand]].join(' '));
      if (!parts.every((part) => haystack.includes(part))) return [];
      return [
        {
          m,
          rank:
            name === target || norm(m.id) === target
              ? 0
              : name.startsWith(target)
                ? 1
                : name.includes(target)
                  ? 2
                  : 3,
        },
      ];
    })
    .sort((a, b) => a.rank - b.rank || (b.m.created ?? 0) - (a.m.created ?? 0))
    .map((x) => x.m);
}
export interface Entry {
  model_id: string;
  stars: number;
  scenario: Use;
  channel: number;
  duration: number;
  paid: boolean;
  recommend: boolean;
  body: string;
  nickname: string;
}
export interface Review extends Entry {
  id: string;
  updated_at: string;
  mine: boolean;
  example?: { en: string; avatar: number };
}
export function isEntry(v: Entry) {
  return (
    Object.hasOwn(byId, v.model_id) &&
    Number.isInteger(v.stars) &&
    v.stars >= 1 &&
    v.stars <= 5 &&
    scenarios.slice(1).includes(v.scenario) &&
    Number.isInteger(v.channel) &&
    !!channels[v.channel] &&
    Number.isInteger(v.duration) &&
    !!durations[v.duration] &&
    typeof v.paid === 'boolean' &&
    typeof v.recommend === 'boolean' &&
    typeof v.body === 'string' &&
    v.body.length <= 2000 &&
    typeof v.nickname === 'string' &&
    v.nickname.trim().length > 0 &&
    v.nickname.length <= 39
  );
}
