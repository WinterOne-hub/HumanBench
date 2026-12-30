'use client';
import { useState, useEffect } from 'react';
import Link from 'next/link';
import { ArrowLeft, LockKeyhole } from 'lucide-react';
import { useApp } from '../components/context';
import { demo, supabase } from '@/lib/store';
const source = 'https://platform.claude.com/docs/en/about-claude/model-deprecations';
const samples = [
  { label: 'Claude Sonnet 4.5', retired: '2026-11-30', votes: 12463, score: 8.8, source },
  { label: 'Claude Opus 4.1', retired: '2026-08-05', votes: 9027, score: 8.6, source },
  { label: 'Claude Sonnet 3.7', retired: '2026-02-19', votes: 8742, score: 8.4, source },
];
export default function Archive() {
  const { t } = useApp();
  const [rows, set] = useState(demo ? samples : []),
    [error, fail] = useState(false);
  useEffect(() => {
    if (supabase)
      void supabase
        .from('final_scores')
        .select('*')
        .order('retired', { ascending: false })
        .then((r) => (r.error ? fail(true) : set(r.data)));
  }, []);
  return (
    <section className="page narrow">
      <Link className="back" href="/">
        <ArrowLeft size={16} />
        {t('模型榜单', 'Rankings')}
      </Link>
      <div className="page-title">
        <h1>{t('退役档案', 'Retired models')}</h1>
        <LockKeyhole size={19} />
      </div>
      <p className="note">
        {demo
          ? t(
              '演示数据 · 评分和人数为模拟值，日期取自 Claude API 退役公告。',
              'Demo scores and counts. Dates refer to the Claude API.',
            ) + ' '
          : ''}
        {t(
          '最终分按退役前有效评分的十分制均值封存，不再随全站均分变化。',
          'Final scores freeze the raw mean before retirement, out of 10.',
        )}
      </p>
      {!demo && !rows.length && !error && (
        <p className="empty">{t('暂无封存评分', 'No archived scores yet')}</p>
      )}
      {error && t('加载失败', 'Could not load archive')}
      {rows.map((r) => (
        <div className="archive-row" key={r.label}>
          <div>
            <h3>{r.label}</h3>
            <a href={r.source} target="_blank" rel="noreferrer">
              {r.retired} · {t('退役公告', 'Source')} ↗
            </a>
          </div>
          <div>
            {t('最终评分', 'Final score')} <strong>{r.score ?? '—'}</strong>
            <small>
              {r.votes.toLocaleString('en-US')}
              {t(' 人评分', ' ratings')}
            </small>
          </div>
        </div>
      ))}
    </section>
  );
}
