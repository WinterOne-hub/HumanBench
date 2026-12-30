import type { Metadata } from 'next';
import { base, repository } from './github';
export const site =
  process.env.HB_ORIGIN ||
  'https://' +
    (repository.split('/')[0] || 'WinterOne-hub').toLowerCase() +
    '.github.io' +
    (repository ? base : '/HumanBench');
export function seo(path: string, name: string, description: string): Metadata {
  const url = site + path;
  const title = path === '/' ? 'HumanBench · ' + name : name + ' · HumanBench';
  const images = [{ url: site + '/exchange.png', width: 2172, height: 724, alt: 'HumanBench' }];
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { title, description, url, siteName: 'HumanBench', type: 'website', images },
    twitter: { card: 'summary_large_image', title, description, images },
  };
}
