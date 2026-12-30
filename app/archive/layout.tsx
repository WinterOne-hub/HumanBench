import { seo } from '@/lib/seo';
export const metadata = seo(
  '/archive/',
  '退役 AI 模型档案',
  '查询已退役模型的截止日期、最终用户评分和官方公告。',
);
export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
