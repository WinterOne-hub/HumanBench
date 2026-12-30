import type { Entry, Review } from './catalog';
import { isEntry } from './catalog';
import { createClient } from '@supabase/supabase-js';
import { base, repository, fetchVotes } from './github';
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
export const demo = !repository && !url && !key;
const localKey = 'humanbench.local.v1';
export const supabase =
  !repository && typeof window !== 'undefined' && url && key
    ? createClient(url, key, { auth: { flowType: 'pkce' } })
    : null;

export type Records = { reviews: Review[]; history: Review[]; asOf?: number };
export const empty: Records = { reviews: [], history: [] };
export function readLocal(): Records {
  const result: Records = JSON.parse(localStorage.getItem(localKey) || 'null') ?? empty;
  return { reviews: result.reviews.filter(isEntry), history: result.history.filter(isEntry) };
}
export async function loadRecords(user: string | null): Promise<Records> {
  if (repository) {
    try {
      return { reviews: await fetchVotes(), history: [] };
    } catch {
      const res = await fetch(base + '/ratings.json', {
        cache: 'no-cache',
        signal: AbortSignal.timeout(10000),
      });
      if (!res.ok) throw Error('Unavailable snapshot');
      const { reviews, asOf } = await res.json();
      if (!Number.isFinite(asOf) || !Array.isArray(reviews) || !reviews.every(isEntry))
        throw Error('Invalid snapshot');
      return { reviews, asOf, history: [] };
    }
  }
  if (demo) return readLocal();
  if (!supabase) throw new Error('Missing Supabase settings');
  const reviews: Review[] = [];
  for (let offset = 0; ; offset += 500) {
    const { data, error } = await supabase
      .from('review_feed')
      .select('*')
      .order('id')
      .range(offset, offset + 499);
    if (error) throw error;
    reviews.push(...data.filter(isEntry));
    if (data.length < 500) break;
  }
  if (!user) return { reviews, history: [] };
  const { data, error } = await supabase
    .from('review_history')
    .select('snapshot')
    .order('archived_at', { ascending: false });
  if (error) throw error;
  return { reviews, history: data.map((r) => ({ ...r.snapshot, mine: true })).filter(isEntry) };
}
export async function change(model: string, value: Entry | null, user: string | null) {
  if (value && (!isEntry(value) || value.model_id !== model)) throw new Error('Invalid review');
  if (demo) {
    const prev = readLocal();
    const old = prev.reviews.find((r) => r.model_id === model);
    const reviews = prev.reviews.filter((r) => r.model_id !== model);
    let history = prev.history;
    if (value) {
      if (old) history = [old, ...history];
      reviews.unshift({
        ...value,
        mine: true,
        updated_at: new Date().toISOString(),
        id: old?.id ?? crypto.randomUUID(),
      });
    } else history = history.filter((r) => r.model_id !== model);
    localStorage.setItem(localKey, JSON.stringify({ reviews, history }));
    return;
  }
  if (!user || !supabase) throw new Error('Sign in required');
  const table = supabase.from('reviews');
  const { error } = value
    ? await table.upsert({ ...value, user_id: user }, { onConflict: 'user_id,model_id' })
    : await table.delete().eq('model_id', model).eq('user_id', user);
  if (error) throw error;
}
