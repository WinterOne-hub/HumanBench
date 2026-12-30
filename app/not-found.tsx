'use client';
import Link from 'next/link';
import { useApp } from './components/context';
export default function NotFound() {
  const { t } = useApp();
  return (
    <div className="empty">
      <h2 style={{ justifyContent: 'center', marginBottom: 16 }}>
        {t('没有找到这个页面', 'Page not found')}
      </h2>
      <Link href="/">{t('返回模型榜单', 'Return to rankings')} →</Link>
    </div>
  );
}
