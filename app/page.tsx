'use client';
import { base, repository } from '@/lib/github';
import Link from 'next/link';
import { useState, useEffect } from 'react';
import { ArrowDown, ArrowUp, ArrowUpDown, CalendarDays, ChevronDown, LayoutGrid, Star } from 'lucide-react';
import { archived, scenarios } from '@/lib/catalog';
import { fmt, pct, ranked, type Range, type Sort } from '@/lib/scoring';
import { useApp, useStats } from './components/context';
import { CompareButton, InfoTag, Logo, Mark, SceneName, Select } from './components/ui';
import { Spark } from './components/charts';
import { Recent } from './components/reviews';

function Highlight({ children }: { children: React.ReactNode }) {
  return <span className="highlight">{children}</span>;
}
function Hero() {
  const { en } = useApp();
  return (
    <section className="hero">
      <div className="hero-copy">
        {en ? (
          <h1>
            Benchmarks tell you what AI can do.
            <br />
            <Highlight>People</Highlight> tell you what it’s like to use.
          </h1>
        ) : (
          <>
            <h1>
              AI 好不好用，<Highlight>用过的人</Highlight>说了算。
            </h1>
            <p>
              Benchmarks tell you what AI can do.
              <br />
              People tell you what it's like to use.
            </p>
          </>
        )}
      </div>
      <img
        alt=""
        src={base + '/exchange.png'}
        width="2172"
        height="724"
        className="people"
        fetchPriority="high"
      />
    </section>
  );
}
function Rank({ i }: { i: number }) {
  return <span className={'rank ' + (i <= 3 ? 'top-rank' : '')}>{String(i).padStart(2, '0')}</span>;
}
function Board() {
  const { t, scene, setScene, range, setRange } = useApp();
  const [sort, order] = useState<Sort>('score');
  const [desc, direction] = useState(true);
  const [more, showMore] = useState(false);
  const [latest, setLatest] = useState(!!repository);
  useEffect(() => {
    setLatest(
      new URLSearchParams(location.search).has('latest') ||
        (!!repository && !new URLSearchParams(location.search).has('rated')),
    );
  }, []);
  const { sync } = useApp();
  const stats = useStats(scene, range).filter((r) => !archived.has(r.model.id));
  const rows = latest
    ? stats.filter((r) => r.model.created).sort((a, b) => b.model.created! - a.model.created!)
    : ranked(stats, sort, desc);
  function heading(field: Sort, label: string, cls = '') {
    const Icon = latest || sort !== field ? ArrowUpDown : desc ? ArrowDown : ArrowUp;
    return (
      <th className={cls} aria-sort={latest || sort !== field ? 'none' : desc ? 'descending' : 'ascending'}>
        <button
          onClick={() => {
            setLatest(false);
            direction(sort === field ? !desc : true);
            order(field);
          }}
        >
          {label}
          <Icon size={13} strokeWidth={2} className={sort === field ? 'active-sort' : 'sort-icon'} />
        </button>
      </th>
    );
  }
  return (
    <section className="board">
      <div className="section-head">
        <h2>
          <Mark type="trophy" />
          {t('模型口碑榜', 'Model rankings')}
        </h2>
        <InfoTag />
        <Select
          icon={<CalendarDays size={15} />}
          label={t('统计时间', 'Rating period')}
          value={range}
          items={[
            [0, t('全部时间', 'All time')],
            [30, t('近 30 天', '30 days')],
            [7, t('近 7 天', '7 days')],
          ]}
          onChange={(v) => setRange(+v as Range)}
        />
      </div>
      <div className="scenes" aria-label={t('使用场景', 'Use case')}>
        {scenarios.map((s) => (
          <button
            key={s}
            aria-pressed={s === scene}
            onClick={() => {
              setScene(s);
              order('score');
              direction(true);
            }}
          >
            {s === 'all' && <LayoutGrid size={15} />}
            <SceneName scene={s} />
          </button>
        ))}
      </div>
      <div className="modes">
        <button aria-pressed={!latest} onClick={() => setLatest(false)}>
          {t('口碑排名', 'Top rated')}
        </button>
        <button aria-pressed={latest} onClick={() => setLatest(true)}>
          {t('最新收录', 'Newest')}
        </button>
        <Link href="/benchmarks">{t('测试集排名', 'Benchmarks')}</Link>
        <Link href="/archive">{t('退役档案', 'Archive')}</Link>
        <small title={sync}>{sync}</small>
      </div>
      <div className="table-frame">
        <table className="ranking">
          <thead>
            <tr>
              <th className="number">#</th>
              <th className="name">{t('模型', 'Model')}</th>
              {heading('score', t('用户评分', 'Score'), 'score-col')}
              {heading('total', t('评分人数', 'Ratings'), 'total-col')}
              {heading('delta', t('30 天趋势', '30d trend'), 'trend-col')}
              {heading('percent', t('推荐率', 'Recommend'), 'percent-col')}
              <th className="vs-col">{t('对比', 'Add')}</th>
            </tr>
          </thead>
          <tbody>
            {rows.slice(0, more ? rows.length : 10).map((row, index) => (
              <tr key={row.model.id}>
                <td className="number">
                  {latest ? (
                    <span className="rank">{index + 1}</span>
                  ) : row.total ? (
                    <Rank i={index + 1} />
                  ) : (
                    <span className="rank">–</span>
                  )}
                </td>
                <td className="name">
                  <Link href={'/model/' + row.model.id}>
                    <Logo id={row.model.id} size={35} />
                    <span>
                      {row.model.name}
                      <small>
                        {row.model.provider}
                        {latest ? ' · ' + new Date(row.model.created! * 1000).toISOString().slice(0, 10) : ''}
                      </small>
                    </span>
                  </Link>
                </td>
                <td className="score-col">
                  <span className="rating">
                    <Star className="gold" fill="currentColor" size={17} strokeWidth={1.6} />
                    {fmt(row.score)}
                  </span>
                  <small className="phone-count">
                    {row.total.toLocaleString('en-US')}
                    {t(' 人', '')}
                  </small>
                </td>
                <td className="total-col">{row.total.toLocaleString('en-US')}</td>
                <td className="trend-col">
                  <Spark row={row} />
                </td>
                <td className="percent-col">{pct(row.percent)}</td>
                <td className="vs-col">
                  <CompareButton id={row.model.id} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length > 10 && (
          <button className="expand" onClick={() => showMore(!more)}>
            {more
              ? t('收起榜单', 'Show fewer')
              : t('查看全部 ' + rows.length + ' 个模型', 'Show all ' + rows.length + ' models')}
            <ChevronDown size={16} style={{ transform: more ? 'rotate(180deg)' : '' }} />
          </button>
        )}
      </div>
    </section>
  );
}
export default function Page() {
  return (
    <>
      <Hero />
      <div className="home-grid">
        <Board />
        <Recent />
      </div>
    </>
  );
}
