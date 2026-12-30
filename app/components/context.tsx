'use client';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import type { Entry, Review, Scenario } from '@/lib/catalog';
import { repository, issueDraft, direct, account, loginPopup, authPost } from '@/lib/github';
import { byId, register, scenarios, archived, models } from '@/lib/catalog';
import { ballots, dayOf, summarize } from '@/lib/scoring';
import type { Bucket, Range, Stats } from '@/lib/scoring';
import { sampleReviews, simulatedCounts } from '@/lib/demo';
import { change, demo, empty, loadRecords, supabase } from '@/lib/store';

type Modal =
  | { kind: 'search' | 'share' | 'rules' | 'login' | 'pick' }
  | { kind: 'write'; id?: string }
  | { kind: 'delete'; id: string };
export type Translate = (zh: string, en: string) => string;
type Context = {
  t: Translate;
  en: boolean;
  toggleLanguage: () => void;
  sync: string;
  now: number;
  today: number;
  reviews: Review[];
  history: Review[];
  data: Bucket[];
  user: string | null;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
  ready: boolean;
  open: (v: Modal | null) => void;
  modal: Modal | null;
  write: (id?: string) => void;
  save: (model: string, value: Entry | null) => Promise<void>;
  selected: string[];
  toggle: (id: string) => void;
  setSelected: (ids: string[]) => void;
  toast: (message: string) => void;
  range: Range;
  setRange: (value: Range) => void;
  scene: Scenario;
  setScene: (v: Scenario) => void;
};
const AppContext = createContext<Context | null>(null);
export function useApp() {
  return useContext(AppContext)!;
}
export function useStats(scene: Scenario = 'all', range: Range = 0): Stats[] {
  const { data, today } = useApp();
  return useMemo(() => summarize(data, today, scene, range), [data, today, scene, range]);
}
export function Provider({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const [en, setEn] = useState(false);
  const t = useCallback<Translate>((zh, eng) => (en ? eng : zh), [en]);
  const [stamp, stampAt] = useState(0);
  const [offline, setOffline] = useState(false);
  const sync = repository
    ? 'OpenRouter · ' + (process.env.NEXT_PUBLIC_HB_DATE || t('目录快照', 'Catalog snapshot'))
    : offline
      ? t('离线目录', 'Cached')
      : stamp
        ? 'OpenRouter · ' + new Date(stamp).toTimeString().slice(0, 5)
        : 'OpenRouter';
  useEffect(() => {
    if (repository) return;
    let cancelled = false,
      firstRun = true;
    async function update() {
      try {
        const r = await fetch('/api/catalog');
        const result = await r.json();
        const count = models.length;
        register(result.items);
        if (supabase) {
          const finals = await supabase.from('final_scores').select('model_id');
          finals.data?.forEach((r) => archived.add(r.model_id));
        }
        if (!cancelled) {
          const ids = new URLSearchParams(location.search).get('models');
          if (ids && firstRun)
            choose(
              Array.from(new Set(ids.split(',')))
                .filter((id) => Object.hasOwn(byId, id) && !archived.has(id))
                .slice(0, 4),
            );
          else choose((prev) => prev.filter((id) => !archived.has(id)));
          firstRun = false;
          if (!demo || models.length !== count) void refresh(sessionUser.current);
        }
        stampAt(result.checked || Date.now());
        setOffline(!!result.offline);
      } catch {
        setOffline(true);
      }
    }
    void update();
    const timer = setInterval(update, 900000);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, []);
  const [now, setNow] = useState(1767225600000);
  const [records, setRecords] = useState(empty);
  const sessionUser = useRef<string | null>(null);
  const [user, setUser] = useState<string | null>(null);
  const [modal, open] = useState<Modal | null>(null);
  const [selected, choose] = useState<string[]>([]);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [message, notify] = useState('');
  const [scene, setScene] = useState<Scenario>('all');
  const [range, setRange] = useState<Range>(0);
  const timeout = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const toast = useCallback((message: string) => {
    notify(message);
    clearTimeout(timeout.current);
    timeout.current = setTimeout(() => notify(''), 2800);
  }, []);
  const today = dayOf(now);
  const [start, setStart] = useState(now);
  const data = useMemo(
    () => [...(demo ? simulatedCounts(today) : []), ...ballots(records.reviews)],
    [today, records.reviews, stamp],
  );
  const reviews = useMemo(
    () =>
      [...records.reviews, ...(demo ? sampleReviews(start) : [])].sort(
        (a, b) => Date.parse(b.updated_at) - Date.parse(a.updated_at),
      ),
    [records.reviews, start],
  );
  const counter = useRef(0);
  const refresh = useCallback(async (uid: string | null) => {
    const req = ++counter.current;
    try {
      const current = await loadRecords(uid);
      if (counter.current === req) {
        setRecords(current);
        setFailed(false);
        setReady(true);
      }
    } catch {
      if (counter.current === req) {
        setFailed(true);
        setReady(false);
      }
    }
  }, []);
  useEffect(() => {
    const time = Date.now();
    setStart(time);
    setNow(time);
    const timer = setInterval(() => setNow(Date.now()), 60000);
    const callback = (uid: string | null) => {
      sessionUser.current = uid;
      setUser(uid);
      setRecords(empty);
      setReady(false);
      void refresh(uid);
    };
    const auth = supabase?.auth.onAuthStateChange((event, session) => {
      if (event !== 'TOKEN_REFRESHED') queueMicrotask(() => callback(session?.user.id ?? null));
    });
    if (!auth) callback(null);
    if (direct)
      void account()
        .then(setUser)
        .catch(() => setUser(null));
    let lastCheck = Date.now();
    function checkVotes() {
      if (repository && !document.hidden && Date.now() - lastCheck >= 15000) {
        lastCheck = Date.now();
        void refresh(null);
      }
    }
    const votesTimer = repository ? setInterval(checkVotes, 300000) : undefined;
    window.addEventListener('focus', checkVotes);
    const onStorage = () => {
      if (demo) void refresh(null);
    };
    window.addEventListener('storage', onStorage);
    try {
      setEn(localStorage.getItem('hb_lang') === 'en');
      const query = new URLSearchParams(location.search);
      const s = query.get('scene') as Scenario;
      if (scenarios.includes(s)) setScene(s);
      const r = Number(query.get('range'));
      if (r === 7 || r === 30) setRange(r);
      const saved =
        query.get('models')?.split(',') ?? JSON.parse(sessionStorage.getItem('hb_selection') || '[]');
      if (Array.isArray(saved)) choose(saved.filter((id) => Object.hasOwn(byId, id)).slice(0, 4));
    } catch {}
    return () => {
      clearInterval(timer);
      window.removeEventListener('focus', checkVotes);
      clearInterval(votesTimer);
      clearTimeout(timeout.current);
      auth?.data.subscription.unsubscribe();
      window.removeEventListener('storage', onStorage);
    };
  }, [refresh]);
  useEffect(() => {
    document.documentElement.lang = en ? 'en' : 'zh-CN';
  }, [en]);
  useEffect(() => {
    open(null);
    notify('');
  }, [path]);
  useEffect(() => {
    const shortcut = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (!modal) open({ kind: 'search' });
      }
    };
    document.addEventListener('keydown', shortcut);
    return () => document.removeEventListener('keydown', shortcut);
  }, [modal]);
  function setSelected(ids: string[]) {
    choose(ids);
    try {
      sessionStorage.setItem('hb_selection', JSON.stringify(ids));
    } catch {}
  }
  function toggle(id: string) {
    if (selected.includes(id)) setSelected(selected.filter((v) => v !== id));
    else if (selected.length < 4) setSelected([...selected, id]);
    else toast(t('最多同时对比 4 个模型', 'Compare up to four models at once'));
  }
  function toggleLanguage() {
    setEn(!en);
    try {
      localStorage.setItem('hb_lang', en ? 'zh' : 'en');
    } catch {}
  }
  function write(id?: string) {
    if (id && archived.has(id)) return toast(t('模型已退役', 'Model retired'));
    if (!repository && !demo && !user) open({ kind: 'login' });
    else open({ kind: 'write', id });
  }
  async function signIn() {
    try {
      setUser(await loginPopup());
    } catch {
      toast(t('登录未完成，请允许弹窗后重试', 'Sign-in incomplete. Allow popups and retry.'));
    }
  }
  async function signOut() {
    try {
      if (!(await authPost('logout')).ok) throw Error();
      setUser(null);
    } catch {
      toast(t('退出失败，请重试', 'Sign-out failed. Try again.'));
    }
  }
  async function save(model: string, value: Entry | null) {
    if (repository && value) {
      if (direct) {
        const res = await authPost('vote', { ...value, nickname: user || '' });
        if (res.status === 401) {
          setUser(null);
          throw Error('expired');
        }
        if (!res.ok) throw Error('Submission failed');
        const { review } = (await res.json()) as { review: Review };
        ++counter.current;
        setRecords((prev) => ({
          ...prev,
          reviews: [
            review,
            ...prev.reviews.filter((r) => r.model_id !== model || r.nickname !== review.nickname),
          ],
        }));
        setNow(Date.now());
        setReady(true);
        setFailed(false);
        open(null);
        toast(t('评价已发布', 'Review published'));
        return;
      }
      const link = issueDraft(value);
      window.open(link, '_blank', 'noopener,noreferrer');
      open(null);
      toast(t('在 GitHub 确认提交后生效', 'Confirm on GitHub to publish'));
      return;
    }
    await change(model, value, user);
    await refresh(user);
    setNow(Date.now());
    open(null);
    toast(
      value
        ? demo
          ? t('评价已保存在此浏览器', 'Review saved in this browser')
          : t('评价已发布', 'Review published')
        : t('评价已删除', 'Review deleted'),
    );
  }
  return (
    <AppContext.Provider
      value={{
        en,
        t,
        toggleLanguage,
        sync,
        now,
        today,
        data,
        reviews,
        history: records.history,
        user,
        signIn,
        signOut,
        ready,
        modal,
        open,
        write,
        save,
        selected,
        toggle,
        setSelected,
        toast,
        range,
        setRange,
        scene,
        setScene,
      }}
    >
      {!failed && records.asOf && (
        <div role="status" style={{ textAlign: 'center', padding: 6, fontSize: 13, background: '#eff4ff' }}>
          {t('GitHub 实时读取暂不可用，评分更新于 ', 'Live GitHub data unavailable. Ratings as of ')}
          {new Date(records.asOf).toLocaleString(en ? 'en-US' : 'zh-CN')}
        </div>
      )}
      {failed && (
        <div className="alert">
          {t('评价加载失败，请检查存储或网络设置。', 'Unable to load reviews. Check storage or connection.')}{' '}
          <button onClick={() => refresh(user)}>{t('重试', 'Retry')}</button>
        </div>
      )}
      {children}
      {message && (
        <div className="toast" role="status">
          {message}
        </div>
      )}
    </AppContext.Provider>
  );
}
