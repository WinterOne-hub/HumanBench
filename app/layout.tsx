import type { Metadata } from 'next';
import '@fontsource-variable/inter';
import './globals.css';
import { Provider } from './components/context';
import Shell from './components/shell';
export const metadata: Metadata = {
  title: { default: 'HumanBench · AI 模型口碑榜', template: '%s · HumanBench' },
  description: "Benchmarks tell you what AI can do. People tell you what it's like to use.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN">
      <body>
        <Provider>
          <Shell>{children}</Shell>
        </Provider>
      </body>
    </html>
  );
}
