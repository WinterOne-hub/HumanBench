'use client';
import { MessagesSquare, ChartNoAxesColumnIncreasing } from 'lucide-react';
import Link from 'next/link';
import { Check, ChevronDown, CircleHelp, Plus, Star } from 'lucide-react';
import { base } from '@/lib/github';
import { byId, labels, type Scenario } from '@/lib/catalog';
import { demo } from '@/lib/store';
import { useApp } from './context';
export function Logo({ id, size = 34 }: { id: string; size?: number }) {
  return (
    <img
      alt=""
      className="model-logo"
      src={base + '/logos/' + byId[id].brand + '.svg'}
      width={size}
      height={size}
    />
  );
}
export function Wordmark() {
  return (
    <Link className="wordmark" href="/">
      <img src={base + '/brand/relay.svg'} alt="" width={36} height={36} />
      HumanBench
    </Link>
  );
}
export function Stars({ value, size = 15 }: { value: number; size?: number }) {
  return (
    <span className="stars" aria-label={value + ' / 5'}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star
          key={n}
          size={size}
          fill="currentColor"
          strokeWidth={1.5}
          className={n <= value ? 'gold' : 'pale'}
        />
      ))}
    </span>
  );
}
export function Mark({ type }: { type: 'trophy' | 'chat' }) {
  const Icon = type === 'chat' ? MessagesSquare : ChartNoAxesColumnIncreasing;
  return <Icon color="#193edd" size={24} />;
}
export function InfoTag() {
  const { open, t } = useApp();
  return (
    <button className="info-tag" onClick={() => open({ kind: 'rules' })}>
      {demo ? t('演示数据', 'Demo data') : t('评分规则', 'Scoring')}
      <CircleHelp size={13} />
    </button>
  );
}
export function CompareButton({ id, long = false }: { id: string; long?: boolean }) {
  const { selected, toggle, t } = useApp();
  const has = selected.includes(id);
  const text = has ? t('已加入对比', 'Selected') : t('加入对比', 'Compare');
  return (
    <button
      className={(long ? 'button outline' : 'add') + (has ? ' checked' : '')}
      aria-label={text + ' ' + byId[id].name}
      title={text}
      aria-pressed={has}
      onClick={() => toggle(id)}
    >
      {has ? <Check size={17} /> : <Plus size={17} />}
      {long && text}
    </button>
  );
}
export function Select({
  label,
  value,
  items,
  onChange,
  icon,
}: {
  label: string;
  value: string | number;
  items: [string | number, string][];
  onChange: (v: string) => void;
  icon?: React.ReactNode;
}) {
  return (
    <label className="select">
      {icon}
      <span>{items.find(([v]) => v === value)?.[1] || label}</span>
      <ChevronDown size={14} />
      <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)}>
        {items.map(([val, text]) => (
          <option value={val} key={val}>
            {text}
          </option>
        ))}
      </select>
    </label>
  );
}
export function SceneName({ scene }: { scene: Scenario }) {
  const { en } = useApp();
  return labels[scene][+en];
}
