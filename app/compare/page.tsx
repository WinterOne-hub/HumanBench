'use client';
import { useEffect, useMemo, useState } from 'react';
import { BenchPanel } from '../components/benchmarks';
import Link from 'next/link';
import { Columns2, Plus, Star, X } from 'lucide-react';
import { archived, models, scenarios } from '@/lib/catalog';
import { fmt, pct, summarize } from '@/lib/scoring';
import { Delta, HistoryChart } from '../components/charts';
import { InfoTag, Logo, SceneName } from '../components/ui';
import { useApp, useStats } from '../components/context';
export default function Page() {
  const { t, selected, toggle, open, today, data, ready, setSelected } = useApp();
  const [init, start] = useState(false);
  useEffect(() => {
    if (!ready || init) return;
    if (!selected.length)
      setSelected(
        models
          .filter((m) => !archived.has(m.id))
          .slice(0, 2)
          .map((m) => m.id),
      );
    start(true);
  }, [ready, init, setSelected, selected]);
  const stats = useStats();
  const rows = selected.map((id) => stats.find((r) => r.model.id === id)!);
  const scenes = useMemo(
    () => scenarios.slice(1).map((s) => ({ s, all: summarize(data, today, s) })),
    [data, today],
  );
  const add = (
    <button className="button outline" onClick={() => open({ kind: 'pick' })}>
      <Plus size={17} />
      {t('添加模型', 'Add model')}
    </button>
  );
  return (
    <div className="page">
      <div className="page-title">
        <h1>
          <Columns2 size={29} />
          {t('模型对比', 'Compare models')}
        </h1>
        <InfoTag />
        {rows.length < 4 && add}
      </div>
      {rows.length === 0 ? (
        <div className="empty">{t('请添加 2 到 4 个模型进行对比', 'Choose 2–4 models to compare')}</div>
      ) : (
        <>
          <div className="compare-scroll panel">
            <table className="comparison">
              <thead>
                <tr>
                  <th>
                    {t('模型', 'Models')}
                    <small>{rows.length} / 4</small>
                  </th>
                  {rows.map(({ model: m }) => (
                    <th key={m.id}>
                      <Link href={'/model/' + m.id}>
                        <Logo id={m.id} />
                        {m.name}
                      </Link>
                      <button
                        className="remove"
                        aria-label={t('移除 ', 'Remove ') + m.name}
                        onClick={() => toggle(m.id)}
                      >
                        <X size={16} />
                      </button>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <tr>
                  <th>{t('用户评分', 'User score')}</th>
                  {rows.map((r) => (
                    <td key={r.model.id}>
                      <span className="rating">
                        <Star className="gold" fill="currentColor" size={18} />
                        {fmt(r.score)}
                      </span>
                    </td>
                  ))}
                </tr>
                <tr>
                  <th>{t('评分人数', 'Ratings')}</th>
                  {rows.map((r) => (
                    <td key={r.model.id}>{r.total.toLocaleString('en-US')}</td>
                  ))}
                </tr>
                <tr>
                  <th>{t('近 30 天均分', '30-day mean')}</th>
                  {rows.map((r) => (
                    <td key={r.model.id}>{fmt(r.recent)}</td>
                  ))}
                </tr>
                <tr>
                  <th>{t('近 7 天均分', '7-day mean')}</th>
                  {rows.map((r) => (
                    <td key={r.model.id}>{fmt(r.week)}</td>
                  ))}
                </tr>
                <tr>
                  <th>{t('30 天变化', '30-day change')}</th>
                  {rows.map((r) => (
                    <td key={r.model.id}>
                      <Delta delta={r.delta} />
                    </td>
                  ))}
                </tr>
                <tr>
                  <th>{t('推荐率', 'Recommend')}</th>
                  {rows.map((r) => (
                    <td key={r.model.id}>{pct(r.percent)}</td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
          <BenchPanel ids={selected} />
          <section className="panel compare-panel">
            <h3>{t('近 30 天口碑变化', '30-day trend')}</h3>
            <HistoryChart rows={rows} />
          </section>
          <section className="panel compare-panel">
            <h3>{t('不同使用场景的评分', 'Scores by use case')}</h3>
            <div className="compare-scroll">
              <table className="comparison by-use">
                <thead>
                  <tr>
                    <th>{t('使用场景', 'Use')}</th>
                    {rows.map((r) => (
                      <th key={r.model.id}>{r.model.name}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {scenes.map(({ s, all }) => {
                    const scores = selected.map((id) => all.find((r) => r.model.id === id)!.score);
                    const best = Math.max(...scores.map((v) => Number(fmt(v)) || 0));
                    return (
                      <tr key={s}>
                        <th>
                          <SceneName scene={s} />
                        </th>
                        {scores.map((score, i) => (
                          <td
                            className={Number(fmt(score)) === best && scores.length > 1 ? 'best' : ''}
                            key={selected[i]}
                          >
                            {fmt(score)}
                          </td>
                        ))}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
