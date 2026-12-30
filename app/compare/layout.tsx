import { seo } from '@/lib/seo';
export const metadata = seo(
  '/compare/',
  'AI 模型对比 | LLM Comparison',
  '选择 2 至 4 款 AI 模型，比较不同使用场景的用户口碑和公开测试成绩。',
);
export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
