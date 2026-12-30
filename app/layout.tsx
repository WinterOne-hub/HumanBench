import { seo, site } from '@/lib/seo';
import { repository } from '@/lib/github';
import '@fontsource-variable/inter';
import './globals.css';
import { Provider } from './components/context';
import Shell from './components/shell';
export const metadata = seo(
  '/',
  'AI 大模型口碑榜与测试集排名 | LLM Rankings',
  '对比 GPT、Claude、Gemini、DeepSeek、Kimi 等 AI 模型的用户评分与实测成绩，按编程、写作、科研等场景查找适合你的模型。',
);
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN">
      <body>
        {repository && (
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{
              __html: JSON.stringify({
                '@context': 'https://schema.org',
                '@type': 'WebSite',
                name: 'HumanBench',
                url: site + '/',
                inLanguage: ['zh-CN', 'en'],
                sameAs: 'https://github.com/' + repository,
              }).replace(/</g, '\\u003c'),
            }}
          />
        )}
        <Provider>
          <Shell>{children}</Shell>
        </Provider>
      </body>
    </html>
  );
}
