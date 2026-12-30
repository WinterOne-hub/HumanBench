'use client';
import { ArrowRight, Share2, Globe2, PenLine, Search, UserRound, X } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { repository, mineUrl, direct } from '@/lib/github';
import { byId } from '@/lib/catalog';
import { demo } from '@/lib/store';
import { Logo, Wordmark } from './ui';
import { useApp } from './context';
import { Modals } from './modals';
export default function Shell({ children }: { children: React.ReactNode }) {
  const { en, t, toggleLanguage, user, signIn, signOut, open, write, selected, setSelected, toggle } =
    useApp();
  const path = usePathname().replace(/\/$/, '') || '/';
  const profile = demo || user;
  const showBar = path !== '/compare' && selected.length > 0;
  return (
    <>
      <header className="top">
        <div className="wrap header-inner">
          <Wordmark />
          <nav>
            {[
              ['/', t('模型榜单', 'Rankings')],
              ['/benchmarks', t('测试集', 'Benchmarks')],
              ['/compare', t('模型对比', 'Compare')],
              ['/reviews', t('评价广场', 'Reviews')],
            ].map(([href, label]) => (
              <Link
                href={href}
                key={href}
                aria-current={
                  (
                    href === '/'
                      ? path === '/' || path.startsWith('/model')
                      : path === href || path.startsWith(href + '/')
                  )
                    ? 'page'
                    : undefined
                }
              >
                {label}
              </Link>
            ))}
          </nav>
          <div className="actions">
            <button
              className="search-trigger"
              onClick={() => open({ kind: 'search' })}
              aria-label={t('搜索模型', 'Search models')}
            >
              <Search size={17} />
              <span>{t('搜索模型...', 'Search models...')}</span>
              <kbd>⌘ K</kbd>
            </button>
            <button
              className="language"
              aria-label={en ? '切换到中文' : 'Switch to English'}
              title={en ? '切换到中文' : 'Switch to English'}
              onClick={toggleLanguage}
            >
              <Globe2 size={18} />
              {en ? '中' : 'EN'}
            </button>
            {path !== '/me' && (
              <button
                aria-label={t('分享', 'Share')}
                title={t('分享', 'Share')}
                onClick={() => open({ kind: 'share' })}
              >
                <Share2 size={17} />
              </button>
            )}
            <button className="button yellow" onClick={() => write()}>
              <PenLine size={16} strokeWidth={2.2} />
              {t('写评价', 'Review')}
            </button>
            {direct && (
              <button className="login" onClick={user ? signOut : signIn} title={user || 'GitHub'}>
                {user ? t('退出', 'Sign out') : t('GitHub 登录', 'Sign in')}
              </button>
            )}
            {repository && (!direct || user) ? (
              <a
                className="account"
                target="_blank"
                rel="noreferrer"
                href={mineUrl}
                title={t('在 GitHub 管理我的评价', 'Manage my reviews on GitHub')}
                aria-label={t('我的评价', 'My reviews')}
              >
                <UserRound size={19} />
              </a>
            ) : direct ? null : profile ? (
              <Link
                className="account"
                href="/me"
                title={t('我的评价', 'My reviews')}
                aria-label={t('我的评价', 'My reviews')}
              >
                <UserRound size={19} />
              </Link>
            ) : (
              <button className="login" onClick={() => open({ kind: 'login' })}>
                {t('登录', 'Sign in')}
              </button>
            )}
          </div>
        </div>
      </header>
      <main className="wrap">{children}</main>
      <footer className={'wrap' + (showBar ? ' padded' : '')}>
        <Wordmark />
        <span>
          {demo
            ? t('预览版 · 示例数据仅供体验', 'Preview · Illustrative data only')
            : t('人类用户的 AI 体验社区', 'AI reviews by people')}
        </span>
        {repository && <a href={'https://github.com/' + repository}>GitHub</a>}
        {demo && <button onClick={() => open({ kind: 'login' })}>{t('登录预览', 'Sign in preview')}</button>}
        <button onClick={() => open({ kind: 'rules' })}>{t('评分规则', 'How scoring works')}</button>
      </footer>
      {showBar && (
        <div className="compare-bar">
          <strong>
            {t('模型对比', 'Compare')} <small>{selected.length}/4</small>
          </strong>
          {selected.map((id) => (
            <button
              key={id}
              onClick={() => toggle(id)}
              aria-label={t('移除 ', 'Remove ') + byId[id].name}
              title={byId[id].name}
            >
              <Logo id={id} size={22} />
              <span>{byId[id].name}</span>
              <X size={13} />
            </button>
          ))}
          {selected.length === 1 ? (
            <button className="button yellow" onClick={() => open({ kind: 'pick' })}>
              {t('再选一个', 'Add another')}
            </button>
          ) : (
            <Link className="button yellow" href="/compare">
              {t('开始对比', 'Compare')}
              <ArrowRight size={16} />
            </Link>
          )}
          <button onClick={() => setSelected([])} title={t('清空', 'Clear')} aria-label={t('清空', 'Clear')}>
            <X size={18} />
          </button>
        </div>
      )}
      <Modals />
    </>
  );
}
