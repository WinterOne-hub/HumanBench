'use client';
import Link from 'next/link';
import { useState } from 'react';
import { ChevronRight, PenLine, Trash2 } from 'lucide-react';
import {
  archived,
  byId,
  channels,
  durations,
  labels,
  scenarios,
  type Review,
  type Scenario,
} from '@/lib/catalog';
import { repository, issueHome } from '@/lib/github';
import { demo } from '@/lib/store';
import { useApp, type Translate } from './context';
import { Logo, Mark, SceneName, Select, Stars } from './ui';
function elapsed(date: string, now: number, t: Translate) {
  const min = Math.floor((now - Date.parse(date)) / 60000);
  if (min < 1) return t('刚刚', 'Just now');
  if (min < 60) return t(min + ' 分钟前', min + ' min ago');
  if (min < 1440) return t(Math.floor(min / 60) + ' 小时前', Math.floor(min / 60) + 'h ago');
  if (min < 1440 * 7) return t(Math.floor(min / 1440) + ' 天前', Math.floor(min / 1440) + 'd ago');
  return date.slice(0, 10);
}
export function ReviewCard({
  r,
  compact = false,
  hideModel = false,
}: {
  r: Review;
  compact?: boolean;
  hideModel?: boolean;
}) {
  const { en, t, now, write, open } = useApp();
  const m = byId[r.model_id];
  const [expanded, expand] = useState(false);
  const body = en && r.example ? r.example.en : r.body;
  const long = body.length > (compact ? (en ? 150 : 70) : 350) || body.split('\n').length > 3;
  return (
    <article className={'review' + (compact ? ' compact' : '')}>
      <div className="who">
        <span className="initial">{r.mine ? t('我', 'M') : Array.from(r.nickname)[0]}</span>
        <strong>{r.mine ? t('我', 'Me') : r.nickname}</strong>
        {repository && (
          <a className="tag" target="_blank" rel="noreferrer" href={issueHome + '/' + r.id}>
            #{r.id} ↗
          </a>
        )}
        {r.example && <span className="tag">{t('示例', 'Example')}</span>}
        <time dateTime={r.updated_at} title={r.updated_at.slice(0, 16).replace('T', ' ') + ' UTC'}>
          {elapsed(r.updated_at, now, t)}
        </time>
        {hideModel && <Stars value={r.stars} />}
      </div>
      <div className="review-inner">
        {!hideModel && (
          <div className="review-model">
            <Link href={'/model/' + m.id}>
              <Logo id={m.id} size={17} />
              {m.name}
            </Link>
            <Stars value={r.stars} size={compact ? 14 : 16} />
          </div>
        )}
        {body && <p className={long && !expanded ? 'clamp' : ''}>{body}</p>}
        {long && (
          <button className="more-text" onClick={() => expand(!expanded)}>
            {expanded ? t('收起', 'Less') : t('展开全文', 'Read more')}
          </button>
        )}
        {!compact && (
          <div className="meta">
            <span className="tag">
              <SceneName scene={r.scenario} />
            </span>
            {channels[r.channel][+en]} · {durations[r.duration][+en]} ·{' '}
            {r.paid ? t('付费', 'Paid') : t('免费', 'Free')} ·{' '}
            {r.recommend ? t('推荐', 'Recommended') : t('不推荐', 'Not recommended')}
            {r.mine && !archived.has(m.id) && (
              <div className="row-actions">
                <button onClick={() => write(m.id)}>
                  <PenLine size={14} />
                  {t('修改', 'Edit')}
                </button>
                <button onClick={() => open({ kind: 'delete', id: m.id })}>
                  <Trash2 size={14} />
                  {t('删除', 'Delete')}
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </article>
  );
}
export function Recent() {
  const { t, reviews } = useApp();
  const list = reviews.filter((r) => repository || r.body).slice(0, 5);
  return (
    <aside className="recent">
      <div className="section-head">
        <h2>
          <Mark type="chat" />
          {t('最新评价', 'Latest reviews')}
        </h2>
        <Link className="see-all" href="/reviews">
          {t('查看全部', 'View all')}
          <ChevronRight size={15} />
        </Link>
      </div>
      <div className="side-feed">
        {list.map((r) => (
          <ReviewCard compact r={r} key={r.id} />
        ))}
        {!list.length && <EmptyReviews />}
        {list.length > 0 && (
          <Link className="more-reviews" href="/reviews">
            {t('去评价广场看看', 'Explore all reviews')}
            <ChevronRight size={15} />
          </Link>
        )}
      </div>
      {demo && (
        <span className="footnote">
          {t(
            '示例短评仅用于展示，标为「我」的评价保存在本机。',
            'Sample text for preview. Your own reviews stay in this browser.',
          )}
        </span>
      )}
    </aside>
  );
}
export function EmptyReviews({ id }: { id?: string }) {
  const { t, write } = useApp();
  return (
    <div className="empty">
      {t('这里还没有评价。', 'No reviews yet.')}{' '}
      <button onClick={() => write(id)}>{t('写下第一条', 'Write the first one')}</button>
    </div>
  );
}
export function Feed({ id }: { id?: string }) {
  const { t, en, reviews } = useApp();
  const [scene, setScene] = useState<Scenario>('all');
  const [sort, setSort] = useState('recent');
  const list = reviews.filter((r) => (!id || r.model_id === id) && (scene === 'all' || r.scenario === scene));
  if (sort !== 'recent') list.sort((a, b) => (a.stars - b.stars) * (sort === 'high' ? -1 : 1));
  return (
    <div className="feed">
      <div className="feed-controls">
        <h2>{id ? t('用户评价', 'Reviews') : t('全部评价', 'All reviews')}</h2>
        <Select
          label={t('场景', 'Use case')}
          value={scene}
          items={scenarios.map((s) => [s, s === 'all' ? t('全部场景', 'All uses') : labels[s][+en]])}
          onChange={(v) => setScene(v as Scenario)}
        />
        <Select
          label={t('排序', 'Order')}
          value={sort}
          onChange={setSort}
          items={[
            ['recent', t('最新发布', 'Newest')],
            ['high', t('评分最高', 'Highest')],
            ['low', t('评分最低', 'Lowest')],
          ]}
        />
      </div>
      {list.map((r) => (
        <ReviewCard key={r.id} r={r} hideModel={!!id} />
      ))}
      {!list.length && <EmptyReviews id={id} />}
    </div>
  );
}
