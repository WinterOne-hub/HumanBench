'use client';
import { useApp } from '../components/context';
import { byId } from '@/lib/catalog';
import { demo, supabase } from '@/lib/store';
import { EmptyReviews, ReviewCard } from '../components/reviews';
import { Stars } from '../components/ui';
export default function Page() {
  const { t, user, open, reviews, history } = useApp();
  const mine = reviews.filter((r) => r.mine);
  return (
    <section className="page narrow">
      <div className="page-title">
        <h1>{t('我的评价', 'My reviews')}</h1>
        {user ? (
          <button className="button outline" onClick={() => supabase?.auth.signOut()}>
            {t('退出登录', 'Sign out')}
          </button>
        ) : (
          <button className="button yellow" onClick={() => open({ kind: 'login' })}>
            {t('登录', 'Sign in')}
          </button>
        )}
      </div>
      {demo && (
        <div className="note">
          {t(
            '本地预览中，评价与修改记录只保存在当前浏览器。清除网站数据后，这些记录也会消失。',
            'Local preview. Reviews and edits are kept in this browser only. Clearing site data will remove them.',
          )}
        </div>
      )}
      {mine.map((r) => (
        <ReviewCard r={r} key={r.id} />
      ))}
      {!mine.length && <EmptyReviews />}
      {history.length > 0 && (
        <details>
          <summary>
            {t('历史版本', 'Previous reviews')} ({history.length})
          </summary>
          {history.map((r, i) => (
            <div className="revision" key={i}>
              <h3>
                {byId[r.model_id].name} <Stars value={r.stars} />
                <time>{new Date(r.updated_at).toLocaleString()}</time>
              </h3>
              <p>{r.body}</p>
            </div>
          ))}
        </details>
      )}
    </section>
  );
}
