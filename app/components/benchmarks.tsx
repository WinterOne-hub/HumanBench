'use client';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { keys, titles, benchmark, scoreText } from '@/lib/benchmarks';
import { snapshotDate } from '@/lib/epoch';
import { archived, models, byId } from '@/lib/catalog';
import { useApp } from './context';

export function Source() {
  const { t } = useApp();
  return (
    <details className="bench-source">
      <summary>
        Epoch AI · {snapshotDate} · {t('数据来源与排名规则', 'Source & ranking method')}
      </summary>
      <p>
        {t(
          '测试成绩取自 Epoch AI 自行评测的 mean_score，按百分比展示。仅在本站收录、未退役且该项有成绩的版本中按原值排名。同分并列，缺测不计。用户评分另按全站全部时间统计，两者独立。',
          'Percentages show the mean_score from Epoch AI’s own runs. Ranks use unrounded values among active, matched models with results. Ties share rank. User ratings are independent and all-time.',
        )}
      </p>
      <p>
        {t(
          '同版本有多个设置时，依次选 max、xhigh、high、默认、medium、low、none，同配置取最近一次。各模型推理预算可能不同。日期为数据快照日期，模型页列出实际测试日期和配置。',
          'Preset priority is max, xhigh, high, default, medium, low, none. We use the latest run within that preset. Budgets may differ. The snapshot date differs from individual runs, listed on model pages.',
        )}
      </p>
      <a href="https://epoch.ai/benchmarks/use-this-data" target="_blank" rel="noreferrer">
        Epoch AI, Capabilities &amp; benchmarking ↗
      </a>{' '}
      ·{' '}
      <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">
        CC BY 4.0
      </a>
    </details>
  );
}
export function BenchPanel({ ids, detail = false }: { ids: string[]; detail?: boolean }) {
  const { t, en } = useApp();
  const active = models.filter((m) => !archived.has(m.id)).map((m) => m.id);
  return (
    <section className="panel compare-panel bp">
      <div className="section-head">
        <h3>{t('公开测试集成绩', 'Benchmark results')}</h3>
        <Link href="/benchmarks">
          {t('查看排名', 'Rankings')} <ArrowUpRight size={15} />
        </Link>
      </div>
      <div className="compare-scroll">
        <table className="comparison by-use">
          <thead>
            <tr>
              <th>{t('测试集', 'Benchmark')}</th>
              {ids.map((id) => (
                <th key={id}>{detail ? t('成绩 · 站内名次', 'Score · Rank') : byId[id].name}</th>
              ))}
              {detail && <th>{t('测试版本与日期', 'Run & date')}</th>}
            </tr>
          </thead>
          <tbody>
            {keys.map((k) => {
              const { runs, order } = benchmark(k, active);
              const scores = ids.map((id) => runs[id]?.score).filter((s) => s !== undefined);
              const run = runs[ids[0]];
              return (
                <tr key={k}>
                  <th>
                    <Link href={'/benchmarks?set=' + k}>{titles[k][0]} ↗</Link>
                    <small>{titles[k][en ? 2 : 1]}</small>
                  </th>
                  {ids.map((id) => (
                    <td
                      key={id}
                      className={scores.length > 1 && runs[id]?.score === Math.max(...scores) ? 'best' : ''}
                    >
                      {runs[id] ? (
                        <>
                          {scoreText(runs[id].score)}{' '}
                          <small>
                            #{order.get(id)} / {order.size}
                          </small>
                        </>
                      ) : (
                        '—'
                      )}
                    </td>
                  ))}
                  {detail && (
                    <td>
                      {run ? (
                        <>
                          <code>{run.version}</code>
                          <small>{run.date}</small>
                        </>
                      ) : (
                        '—'
                      )}
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <span className="footnote">
        {t(
          '名次仅含本站有该项成绩的模型。— 表示没有匹配的公开成绩。',
          'Ranked among matched models only. — means no matching result.',
        )}
      </span>
      <Source />
    </section>
  );
}
