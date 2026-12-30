import { seo } from '@/lib/seo';
import Rankings from './rankings';
export const metadata = seo(
  '/benchmarks/',
  'AI 测试集排名 | LLM Benchmarks',
  '比较 FrontierMath、GPQA Diamond、SWE-bench Verified 等八项公开评测与用户口碑。',
);
export default function Page() {
  return <Rankings />;
}
