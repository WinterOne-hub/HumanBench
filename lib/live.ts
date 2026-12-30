const brands = {
  anthropic: 'claude',
  openai: 'openai',
  google: 'gemini',
  deepseek: 'deepseek',
  moonshotai: 'kimi',
  qwen: 'qwen',
  'z-ai': 'zhipu',
  'x-ai': 'grok',
  meta: 'meta',
  minimax: 'minimax',
  mistralai: 'mistral',
  bytedance: 'doubao',
  tencent: 'tencent',
  xiaomi: 'xiaomi',
  baidu: 'baidu',
} as const;
type Row = { id: string; name: string; created: number; architecture: { output_modalities: string[] } };
export function normalize(data: Row[]) {
  return data
    .flatMap((r) => {
      const [vendor, slug] = r.id.split('/');
      if (
        !Object.hasOwn(brands, vendor) ||
        !/^[a-z0-9._-]+$/.test(slug) ||
        r.created < 1788220800 ||
        !Number.isFinite(r.created) ||
        r.architecture?.output_modalities?.join() !== 'text' ||
        /embedding|moderation|router|latest/.test(slug)
      )
        return [];
      return [
        {
          id: slug.replaceAll('.', '-'),
          brand: brands[vendor as keyof typeof brands],
          name: r.name.split(': ').at(-1)!,
          created: r.created,
          source: r.id,
        },
      ];
    })
    .sort((a, b) => b.created - a.created);
}
