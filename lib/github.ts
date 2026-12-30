import { archived, byId, isEntry, type Entry, type Review } from './catalog.ts';

export const repository = process.env.NEXT_PUBLIC_HB_REPO || '';
export const base = process.env.NEXT_PUBLIC_HB_BASE || '';
export const issueHome = 'https://github.com/' + repository + '/issues';
export const mineUrl = issueHome + '?q=' + encodeURIComponent('is:issue author:@me "[HumanBench]" in:title');
const marker = '[HumanBench] ';
export function issueDraft(entry: Entry, repo = repository) {
  if (!isEntry(entry) || archived.has(entry.model_id)) throw Error('Invalid rating');
  const { model_id, stars, scenario, channel, duration, paid, recommend, body } = entry;
  const url = new URL('https://github.com/' + repo + '/issues/new');
  url.searchParams.set('title', marker + model_id);
  url.searchParams.set(
    'body',
    [
      'HumanBench v1',
      JSON.stringify({ model_id, stars, scenario, channel, duration, paid, recommend }),
      '',
      body.trim(),
    ].join('\n'),
  );
  if (url.href.length > 7500) throw Error('Review too long');
  return url.href;
}
type Issue = {
  number: number;
  title: string;
  user: { id: number; login: string; type: string } | null;
  body: string | null;
  state: string;
  created_at: string;
  pull_request?: unknown;
};
export function fromIssues(issues: Issue[]): Review[] {
  const seen = new Set<string>();
  const votes: Review[] = [];
  for (const item of [...issues].sort((a, b) => b.number - a.number)) {
    const u = item.user;
    if (
      !u ||
      u.type !== 'User' ||
      !Number.isSafeInteger(u.id) ||
      !Number.isSafeInteger(item.number) ||
      item.pull_request ||
      !item.title.startsWith(marker) ||
      !Number.isFinite(Date.parse(item.created_at))
    )
      continue;
    const model = item.title.slice(marker.length);
    if (!Object.hasOwn(byId, model) || archived.has(model)) continue;
    const key = u.id + ':' + model;
    if (seen.has(key)) continue;
    const [version, json, ...body] = (item.body || '').replaceAll('\r\n', '\n').split('\n');
    if (version !== 'HumanBench v1') continue;
    // Closing the newest ballot withdraws the vote, without reinstating an older one.
    if (item.state === 'closed') {
      seen.add(key);
      continue;
    }
    if (item.state !== 'open' || !json || json.length > 500) continue;
    try {
      const { model_id, stars, scenario, channel, duration, paid, recommend } = JSON.parse(json);
      const entry = {
        model_id,
        stars,
        scenario,
        channel,
        duration,
        paid,
        recommend,
        body: body.join('\n').trim(),
        nickname: u.login,
      };
      if (model_id !== model || typeof scenario !== 'string' || !isEntry(entry)) continue;
      seen.add(key);
      votes.push({ ...entry, id: String(item.number), updated_at: item.created_at, mine: false });
    } catch {
      continue;
    }
  }
  return votes;
}
export async function fetchVotes(repo = repository, request = fetch) {
  const items: Issue[] = [];
  for (let page = 1; ; page++) {
    const res = await request(
      'https://api.github.com/repos/' +
        repo +
        '/issues?state=all&per_page=100&sort=created&direction=desc&page=' +
        page,
      { credentials: 'omit', signal: AbortSignal.timeout(12000) },
    );
    if (!res.ok) throw Error('GitHub ' + res.status);
    const chunk: Issue[] = await res.json();
    if (!Array.isArray(chunk)) throw Error('Unexpected issue feed');
    items.push(...chunk);
    if (chunk.length < 100 || !res.headers.get('link')?.includes('rel="next"')) break;
  }
  return fromIssues(items);
}
export const direct = !!repository && process.env.NEXT_PUBLIC_HB_AUTH === '1';
export async function account() {
  const res = await fetch('/api/github/session', { cache: 'no-store' });
  if (!res.ok) throw Error('Session unavailable');
  return (await res.json()).login as string | null;
}
export function loginPopup() {
  const popup = window.open('/api/github/start', '_blank', 'popup,width=550,height=720');
  if (!popup) throw Error('Popup blocked');
  return new Promise<string>((resolve, reject) => {
    const end = Date.now() + 600000;
    const timer = setInterval(async () => {
      try {
        const login = await account();
        if (login) {
          clearInterval(timer);
          return resolve(login);
        }
      } catch {}
      if (Date.now() > end) {
        clearInterval(timer);
        reject(Error('Sign in cancelled'));
      }
    }, 2000);
  });
}
export async function authPost(action: 'vote' | 'logout', value?: Entry) {
  return fetch('/api/github/' + action, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(value || {}),
  });
}
