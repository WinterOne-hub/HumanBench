import { seo } from '@/lib/seo';
import { byId, models } from '@/lib/catalog';
import { notFound } from 'next/navigation';
import Detail from './detail';
export function generateStaticParams() {
  return models.map((m) => ({ id: m.id }));
}
export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!Object.hasOwn(byId, id)) notFound();
  const { provider, name } = byId[id];
  return seo(
    '/model/' + id + '/',
    name + ' 用户评价与测试成绩',
    `查看 ${provider} 的 ${name} 用户评分、使用场景、推荐率与公开基准测试结果，和其他 AI 模型同台对比。`,
  );
}
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[a-z0-9_-]+$/.test(id)) notFound();
  return <Detail id={id} />;
}
