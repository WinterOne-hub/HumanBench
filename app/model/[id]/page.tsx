import { byId, models } from '@/lib/catalog';
import { notFound } from 'next/navigation';
import Detail from './detail';
export function generateStaticParams() {
  return models.map((m) => ({ id: m.id }));
}
export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return { title: byId[id]?.name };
}
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[a-z0-9_-]+$/.test(id)) notFound();
  return <Detail id={id} />;
}
