'use client';
import { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { ArrowDown, ChartNoAxesColumnIncreasing, Star } from 'lucide-react';
import { useApp, useStats } from '../components/context';
import { Logo, CompareButton } from '../components/ui';
import { Source } from '../components/benchmarks';
import { benchmark, keys, ranks, scoreText, titles, type Key } from '@/lib/benchmarks';
import { archived } from '@/lib/catalog';
import { fmt } from '@/lib/scoring';
import { demo } from '@/lib/store';

function Interactive({ initial }: { initial?: Key }) {
  const params = useSearchParams();
  return <Board initial={initial} params={params} />;
}
function Board({
  initial,
  params = new URLSearchParams(),
}: {
  initial?: Key;
  params?: Pick<URLSearchParams, 'get' | 'has'>;
}) {
  const { en, t } = useApp();

  const key = params.get('set') as Key;
  const k = initial ?? (keys.includes(key) ? key : keys[0]);
  const human = params.get('sort') === 'human',
    both = params.has('both') ? params.get('both') === '1' : demo;
  function filters(s: Key, b: boolean, h: boolean) {
    return '?set=' + s + '&both=' + Number(b) + '&sort=' + (h ? 'human' : 'test');
  }
  function sortHuman(h: boolean) {
    window.history.replaceState(null, '', location.pathname + filters(k, both, h));
  }
  function filter(b: boolean) {
    window.history.replaceState(null, '', location.pathname + filters(k, b, human));
  }
  const active = useStats().filter((r) => !archived.has(r.model.id));
  const { runs, order } = benchmark(
    k,
    active.map((r) => r.model.id),
  );
  const people = ranks(active.flatMap((r) => (r.score === null ? [] : [[r.model.id, r.score]])));
  const sort = human ? people : order;
  const rows = active
    .filter(({ model: m, score }) => order.has(m.id) && (!both || score !== null))
    .sort(
      (a, b) =>
        (sort.get(a.model.id) ?? Infinity) - (sort.get(b.model.id) ?? Infinity) ||
        order.get(a.model.id)! - order.get(b.model.id)!,
    );
  return (
    <section className="page benchmark-page">
      <div className="page-title">
        <h1>
          <ChartNoAxesColumnIncreasing color="#193edd" />
          {t('测试集排名', 'Benchmarks')}
        </h1>
      </div>
      <div className="bench-tabs">
        {keys.map((s) => (
          <Link
            key={s}
            href={'/benchmarks/' + s + '/' + filters(s, both, human)}
            scroll={false}
            aria-current={s === k ? 'page' : undefined}
          >
            {titles[s][0]}
          </Link>
        ))}
      </div>
      <div className="bench-bar">
        <div>
          <h2>{titles[k][0]}</h2>
          <span>
            {titles[k][en ? 2 : 1]} · {order.size}
            {t(' 个模型有成绩', ' matched models')}
          </span>
        </div>
        <label>
          <input
            type="checkbox"
            key={String(both)}
            defaultChecked={both}
            onChange={(e) => filter(e.target.checked)}
          />
          {t('仅看两项都有分', 'Only show models with both scores')}
        </label>
      </div>
      <Source />
      <p className="bench-note">
        {demo
          ? t('测试成绩来自公开评测，用户评分为演示数据。', 'Public test results · demo user ratings. ')
          : ''}
        {t(
          '测试名次按本站已测模型计算，口碑名次按全站已评分模型计算。筛选不改变名次。',
          'Test ranks cover matched models and user ranks cover all rated models. Filtering keeps the original ranks.',
        )}
      </p>
      <div className="table-frame">
        <table className="ranking bench-table">
          <thead>
            <tr>
              <th className="name">{t('模型 / 测试配置', 'Model / preset')}</th>
              <th aria-sort={!human ? 'descending' : 'none'}>
                <button onClick={() => sortHuman(false)}>
                  {t('测试成绩', 'Test score')}
                  {!human && <ArrowDown size={13} />}
                </button>
              </th>
              <th aria-sort={human ? 'descending' : 'none'}>
                <button onClick={() => sortHuman(true)}>
                  {t('用户评分', 'User score')}
                  {human && <ArrowDown size={13} />}
                </button>
              </th>
              <th className="vs-col">{t('对比', 'Add')}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ model: m, score, total }) => {
              const r = runs[m.id];
              return (
                <tr key={m.id}>
                  <td className="name">
                    <Link href={'/model/' + m.id}>
                      <Logo id={m.id} size={30} />
                      <span>
                        {m.name}
                        <small title={r.version}>
                          {r.version.split('_')[1] || t('默认', 'Default')} · {r.date}
                        </small>
                      </span>
                    </Link>
                  </td>
                  <td>
                    <div className="bench-value">
                      <b>#{order.get(m.id)}</b>
                      <span className="bench-track">
                        <i style={{ width: scoreText(r.score) }} />
                      </span>
                      <strong>{scoreText(r.score)}</strong>
                    </div>
                  </td>
                  <td>
                    {score === null ? (
                      '—'
                    ) : (
                      <div className="bench-value human" title={total + t(' 人评分', ' ratings')}>
                        <b>#{people.get(m.id)}</b>
                        <span className="bench-track">
                          <i style={{ width: score * 10 + '%' }} />
                        </span>
                        <strong>
                          <Star size={13} fill="currentColor" />
                          {fmt(score)}
                        </strong>
                      </div>
                    )}
                  </td>
                  <td>
                    <CompareButton id={m.id} />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {!rows.length && (
          <p className="empty">{t('当前没有同时具备两项成绩的模型', 'No models with both scores yet.')}</p>
        )}
      </div>
    </section>
  );
}
export default function Rankings({ initial }: { initial?: Key }) {
  return (
    <Suspense fallback={<Board initial={initial} />}>
      <Interactive initial={initial} />
    </Suspense>
  );
}
