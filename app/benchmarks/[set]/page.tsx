import { seo } from '@/lib/seo';
import { keys, titles, type Key } from '@/lib/benchmarks';
import { notFound } from 'next/navigation';
import Rankings from '../rankings';
export function generateStaticParams() {
  return keys.map((set) => ({ set }));
}
type Props = { params: Promise<{ set: Key }> };
export async function generateMetadata({ params }: Props) {
  const { set } = await params;
  if (!keys.includes(set)) notFound();
  const [name, zh, en] = titles[set];
  return seo(
    '/benchmarks/' + set + '/',
    name + ' 排行榜 · ' + zh,
    `比较各 AI 模型在 ${name}（${en}）上的实测分数、名次与用户评分。成绩来自 Epoch AI。`,
  );
}
export default async function Page({ params }: Props) {
  const { set } = await params;
  if (!keys.includes(set)) notFound();
  return <Rankings initial={set} />;
}
