'use client';
import { BenchPanel } from '../../components/benchmarks';
import Link from 'next/link';
import { ArrowLeft, PenLine, Star } from 'lucide-react';
import { fmt, pct } from '@/lib/scoring';
import { archived, models } from '@/lib/catalog';
import { useApp, useStats } from '../../components/context';
import { CompareButton, InfoTag, Logo } from '../../components/ui';
import { Delta, HistoryChart } from '../../components/charts';
import { Feed } from '../../components/reviews';
export default function Detail({ id }: { id: string }) {
  const { t, write, reviews } = useApp();
  const row = useStats().find((r) => r.model.id === id)!;
  if (archived.has(id))
    return (
      <div className="empty">
        <Link href="/archive">{t('模型已退役，查看最终评分', 'Retired · View final scores')} →</Link>
      </div>
    );
  if (!row)
    return (
      <div className="empty">
        {t('正在查询目录，若未找到请返回榜单', 'Checking catalog. If unavailable, return to rankings.')}{' '}
        <Link href="/">← HumanBench</Link>
      </div>
    );
  const { model } = row;
  const mine = reviews.find((r) => r.mine && r.model_id === id);
  const siblings = models
    .filter((m) => m.brand === model.brand && m.id !== id && !archived.has(m.id))
    .slice(0, 6);
  return (
    <div className="page">
      <Link className="back" href="/">
        <ArrowLeft size={16} />
        {t('模型榜单', 'Rankings')}
      </Link>
      <div className="detail-head">
        <Logo id={id} size={54} />
        <div>
          <h1>{model.name}</h1>
          <span>
            {model.provider}
            {model.source && (
              <a href={'https://openrouter.ai/' + model.source} target="_blank" rel="noreferrer">
                {' '}
                · OpenRouter ↗
              </a>
            )}
          </span>
        </div>
        <div className="detail-actions">
          <CompareButton id={id} long />
          <button className="button yellow" onClick={() => write(id)}>
            <PenLine size={16} />
            {mine ? t('修改评价', 'Edit review') : t('写评价', 'Review')}
          </button>
        </div>
      </div>
      <div className="detail-grid">
        <section className="panel stats-panel">
          <div className="section-head">
            <h3>{t('用户评分', 'User score')}</h3>
            <InfoTag />
          </div>
          <div className="stat-summary">
            <div>
              <strong>{fmt(row.score)}</strong> / 10
              <small>
                {row.total.toLocaleString('en-US')}
                {t(' 人评分', ' ratings')}
              </small>
            </div>
            <div className="dist">
              {[5, 4, 3, 2, 1].map((n) => {
                const percent = row.total ? (row.counts[n - 1] * 100) / row.total : 0;
                return (
                  <div key={n} title={row.counts[n - 1].toLocaleString('en-US') + t(' 人', ' ratings')}>
                    {n}
                    <Star size={12} className="gold" fill="currentColor" />
                    <span>
                      <i style={{ width: percent + '%' }} />
                    </span>
                    {Math.round(percent)}%
                  </div>
                );
              })}
            </div>
          </div>
          <div className="metrics">
            {[
              [t('原始均分', 'Raw mean'), fmt(row.mean)],
              [t('近 30 天', '30 days'), fmt(row.recent)],
              [t('近 7 天', '7 days'), fmt(row.week)],
              [t('推荐率', 'Recommend'), pct(row.percent)],
            ].map(([text, value]) => (
              <div key={text}>
                {text}
                <strong>{value}</strong>
              </div>
            ))}
          </div>
        </section>
        <section className="panel">
          <div className="section-head">
            <h3>{t('近 30 天口碑变化', '30-day trend')}</h3>
            <Delta delta={row.delta} />
          </div>
          <HistoryChart rows={[row]} />
        </section>
      </div>
      <BenchPanel ids={[id]} detail />
      <div className="detail-bottom">
        <Feed id={id} />
        <aside className="panel related">
          <h3>{t('同厂其他模型', 'From the same provider')}</h3>
          {siblings.map((m) => (
            <Link key={m.id} href={'/model/' + m.id}>
              <Logo id={m.id} size={23} />
              {m.name}
            </Link>
          ))}
          {!siblings.length && <Link href="/">{t('查看全部模型', 'Explore all models')}</Link>}
        </aside>
      </div>
    </div>
  );
}
