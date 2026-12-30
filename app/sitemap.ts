import type { MetadataRoute } from 'next';
import { site } from '@/lib/seo';
import { models } from '@/lib/catalog';
import { keys } from '@/lib/benchmarks';
export const dynamic = 'force-static';
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    '/',
    '/benchmarks/',
    '/reviews/',
    '/compare/',
    '/archive/',
    ...keys.map((k) => '/benchmarks/' + k + '/'),
    ...models.map((m) => '/model/' + m.id + '/'),
  ].map((path) => ({ url: site + path }));
}
