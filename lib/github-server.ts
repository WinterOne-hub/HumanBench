import { randomBytes, createHash } from 'node:crypto';
import { issueDraft, fromIssues } from './github.ts';
type Config = { origin: string; repo: string; client: string; secret: string };
const nonce = () => randomBytes(32).toString('base64url');
const prefix = '/api/github/';
const sid = '__Host-hb-session',
  flow = '__Host-hb-flow';
function cookie(name: string, value: string, seconds: number) {
  return name + '=' + value + '; Max-Age=' + seconds + '; Path=/; Secure; HttpOnly; SameSite=Lax';
}
function read(req: Request, name: string) {
  return (
    req.headers
      .get('cookie')
      ?.split(/;\s*/)
      .find((x) => x.startsWith(name + '='))
      ?.slice(name.length + 1) || ''
  );
}
function json(data: unknown, status = 200, set?: string) {
  const res = Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } });
  if (set) res.headers.append('Set-Cookie', set);
  return res;
}
// Single-process only. Tokens never enter the browser or static build.
export function githubHandler(cfg: Config, request = fetch) {
  const sessions = new Map<string, { login: string; token: string; expires: number }>();
  const pending = new Map<string, { state: string; verifier: string; expires: number }>();
  const callback = cfg.origin + prefix + 'callback';
  return async function handle(req: Request, action: string) {
    if (!cfg.client || !cfg.secret || !cfg.repo || !/^https:\/\/[^/]+$/.test(cfg.origin))
      return json({}, 404);
    const url = new URL(req.url);
    const id = read(req, sid);
    const now = Date.now();
    for (const map of [sessions, pending]) for (const [k, v] of map) if (v.expires <= now) map.delete(k);
    const session = sessions.get(id);
    const api = async (path: string, token: string, body?: string) =>
      request('https://api.github.com/' + path, {
        method: body ? 'POST' : 'GET',
        headers: {
          Authorization: 'Bearer ' + token,
          Accept: 'application/vnd.github+json',
          'Content-Type': 'application/json',
          'User-Agent': 'HumanBench',
        },
        body,
        redirect: 'error',
        cache: 'no-store',
        signal: AbortSignal.timeout(15000),
      });
    try {
      if (req.method === 'GET' && action === 'session') return json({ login: session?.login ?? null });
      if (req.method === 'GET' && action === 'start') {
        if (pending.size >= 2000) return json({}, 429);
        const key = nonce(),
          state = nonce(),
          verifier = nonce();
        pending.set(key, { state, verifier, expires: now + 600000 });
        const q = new URLSearchParams({
          client_id: cfg.client,
          redirect_uri: callback,
          state,
          code_challenge: createHash('sha256').update(verifier).digest('base64url'),
          code_challenge_method: 'S256',
        });
        return new Response(null, {
          status: 302,
          headers: {
            Location: 'https://github.com/login/oauth/authorize?' + q,
            'Set-Cookie': cookie(flow, key, 600),
            'Cache-Control': 'no-store',
          },
        });
      }
      if (req.method === 'GET' && action === 'callback') {
        const key = read(req, flow),
          auth = pending.get(key),
          code = url.searchParams.get('code');
        if (!auth || !code || auth.state !== url.searchParams.get('state')) return json({}, 403);
        pending.delete(key);
        const response = await request('https://github.com/login/oauth/access_token', {
          method: 'POST',
          headers: { Accept: 'application/json' },
          body: new URLSearchParams({
            client_id: cfg.client,
            client_secret: cfg.secret,
            code,
            redirect_uri: callback,
            code_verifier: auth.verifier,
          }),
          redirect: 'error',
          signal: AbortSignal.timeout(15000),
        });
        if (!response.ok) return json({}, 502);
        const result = await response.json();
        if (!result.access_token) return json({}, 401);
        const profile = await api('user', result.access_token);
        if (!profile.ok) return json({}, 401);
        const { login, type } = await profile.json();
        if (!login || type !== 'User') return json({}, 403);
        const ttl = Math.min(8 * 3600, Number(result.expires_in) || 28800);
        const fresh = nonce();
        sessions.delete(id);
        sessions.set(fresh, { login, token: result.access_token, expires: now + ttl * 1000 });
        const res = new Response(
          '<!doctype html><meta charset=utf-8><title>HumanBench</title>已登录，可关闭本窗口。 Signed in. You can close this window.<script>window.close()</script>',
          {
            headers: {
              'Content-Type': 'text/html;charset=utf-8',
              'Cache-Control': 'no-store',
              'Referrer-Policy': 'no-referrer',
              'Content-Security-Policy':
                "default-src 'none'; script-src 'unsafe-inline'; frame-ancestors 'none'",
            },
          },
        );
        res.headers.append('Set-Cookie', cookie(sid, fresh, ttl));
        res.headers.append('Set-Cookie', cookie(flow, '', 0));
        return res;
      }
      if (
        req.method !== 'POST' ||
        req.headers.get('origin') !== cfg.origin ||
        req.headers.get('content-type') !== 'application/json'
      )
        return json({}, 403);
      if (action === 'logout') {
        sessions.delete(id);
        return json({}, 200, cookie(sid, '', 0));
      }
      if (action !== 'vote') return json({}, 404);
      if (!session) return json({}, 401);
      if (Number(req.headers.get('content-length')) > 12000) return json({}, 413);
      let draft;
      try {
        const entry = await req.json();
        if (entry.nickname !== session.login) return json({}, 401);
        if (
          typeof entry.model_id !== 'string' ||
          typeof entry.scenario !== 'string' ||
          typeof entry.body !== 'string' ||
          entry.body.length > 650
        )
          return json({}, 400);
        draft = new URL(issueDraft({ ...entry, nickname: session.login }, cfg.repo)).searchParams;
      } catch {
        return json({}, 400);
      }
      const saved = await api(
        'repos/' + cfg.repo + '/issues',
        session.token,
        JSON.stringify({ title: draft.get('title'), body: draft.get('body') }),
      );
      if (saved.status === 401) {
        sessions.delete(id);
        return json({}, 401);
      }
      if (!saved.ok) return json({}, saved.status);
      const [review] = fromIssues([await saved.json()]);
      return review ? json({ review }, 201) : json({}, 502);
    } catch {
      return json({}, 502);
    }
  };
}
