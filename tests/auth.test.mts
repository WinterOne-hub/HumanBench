import { test } from 'node:test';
import assert from 'node:assert/strict';
import { githubHandler } from '../lib/github-server.ts';
import { findModels } from '../lib/catalog.ts';
test('search combines bilingual aliases, provider and version', () => {
  assert.equal(findModels('ＧＰＴ ５．５')[0].id, 'gpt-5-5');
  assert.ok(findModels('谷歌 Pro').some((m) => m.id === 'gemini-3-1-pro'));
  assert.ok(findModels('4.7 Anthropic').some((m) => m.id === 'claude-opus-4-7'));
});
test('GitHub sign-in authorizes repeated votes, blocks invalid requests and ends on logout', async () => {
  const origin = 'https://site.example',
    repo = 'sample/HumanBench';
  let grants = 0,
    votes = 0,
    expired = false;
  const handler = githubHandler({ origin, repo, client: 'client', secret: 'secret' }, async (input, init) => {
    const path = String(input);
    if (path === 'https://github.com/login/oauth/access_token') {
      grants++;
      assert.ok(new URLSearchParams(String(init?.body)).get('code_verifier'));
      return Response.json({ access_token: 'test-only-token' });
    }
    assert.equal(new Headers(init?.headers).get('authorization'), 'Bearer test-only-token');
    const user = { login: 'tester', type: 'User', id: 9 };
    if (path === 'https://api.github.com/user') return Response.json(user);
    assert.equal(path, 'https://api.github.com/repos/' + repo + '/issues');
    if (expired) return new Response(null, { status: 401 });
    return Response.json({
      ...JSON.parse(String(init?.body)),
      user,
      number: ++votes,
      state: 'open',
      created_at: new Date().toISOString(),
    });
  });
  const call = (action: string, cookie = '', data?: unknown, site = origin, query = '') =>
    handler(
      new Request(origin + '/api/github/' + action + query, {
        method: data ? 'POST' : 'GET',
        headers: { cookie, origin: site, 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      }),
      action,
    );
  const vote = {
    model_id: 'gpt-5-5',
    stars: 4,
    scenario: 'work',
    channel: 0,
    duration: 1,
    paid: true,
    recommend: true,
    body: 'test',
    nickname: 'tester',
  };
  const login = async () => {
    const start = await call('start');
    const flow = start.headers.getSetCookie()[0].split(';')[0];
    const state = new URL(start.headers.get('location')!).searchParams.get('state');
    assert.equal((await call('callback', flow, undefined, origin, '?code=a&state=wrong')).status, 403);
    const complete = () => call('callback', flow, undefined, origin, '?code=a&state=' + state);
    const res = await complete();
    assert.equal((await complete()).status, 403);
    const cookie = res.headers.getSetCookie()[0];
    assert.match(cookie, /HttpOnly/);
    assert.doesNotMatch(cookie, /test-only-token/);
    return cookie.split(';')[0];
  };
  assert.equal((await call('vote', '', vote)).status, 401);
  const cookie = await login();
  assert.equal((await call('session', cookie)).status, 200);
  assert.equal((await call('vote', cookie, vote, 'https://other.example')).status, 403);
  assert.equal((await call('vote', cookie, { ...vote, nickname: 'other' })).status, 401);
  assert.equal((await call('vote', cookie, { ...vote, stars: 9 })).status, 400);
  for (const stars of [4, 5]) {
    const result = await call('vote', cookie, { ...vote, stars });
    assert.equal(result.status, 201);
    const { review } = await result.json();
    assert.equal(review.nickname, 'tester');
    assert.equal(review.stars, stars);
  }
  assert.equal(grants, 1);
  assert.equal(votes, 2);
  await call('logout', cookie, {});
  assert.equal((await call('vote', cookie, vote)).status, 401);
  const second = await login();
  expired = true;
  assert.equal((await call('vote', second, vote)).status, 401);
  assert.equal((await (await call('session', second)).json()).login, null);
});
