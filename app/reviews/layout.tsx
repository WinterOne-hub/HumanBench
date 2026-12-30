import { seo } from '@/lib/seo';
export const metadata = seo('/reviews/', 'AI 模型用户评价', '按场景查看用户的 AI 使用体验、星级与推荐意愿。');
export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
