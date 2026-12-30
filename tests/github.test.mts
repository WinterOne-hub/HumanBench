import { test } from 'node:test';
import assert from 'node:assert/strict';
import { issueDraft, fromIssues, fetchVotes } from '../lib/github.ts';
const repo = 'sample/HumanBench';
const vote = {
  model_id: 'gpt-5-5',
  stars: 4,
  scenario: 'work',
  channel: 0,
  duration: 1,
  paid: true,
  recommend: true,
  body: '中文 & + #\n测试',
  nickname: 'Visitor',
} as const;
function issue(number: number, stars = 4) {
  const url = new URL(issueDraft({ ...vote, stars }, repo));
  return {
    title: url.searchParams.get('title')!,
    number,
    body: url.searchParams.get('body')!,
    user: { type: 'User', id: 5, login: 'tester' },
    created_at: '2026-12-30T08:00:00Z',
    state: 'open',
  };
}
test('public issue round trip uses numeric author ID and newest issue per version', () => {
  const old = issue(3),
    fresh = issue(7, 2);
  old.user.login = 'before';
  const [v, ...rest] = fromIssues([fresh, old]);
  assert.equal(rest.length, 0);
  assert.equal(v.stars, 2);
  assert.equal(v.nickname, 'tester');
  assert.equal(v.body, vote.body);
  assert.equal(fromIssues([old, { ...fresh, state: 'closed' }]).length, 0);
  assert.equal(fromIssues([old, { ...fresh, user: { ...fresh.user, id: 12 } }]).length, 2);
});
test('reject invalid ratings, mismatched models, bot issues and pull requests', () => {
  const x = issue(1);
  assert.equal(
    fromIssues([
      { ...x, body: x.body.replace('"stars":4', '"stars":6') },
      { ...x, body: 'bad' },
      { ...x, title: '[HumanBench] glm-4-7' },
      { ...x, pull_request: {} },
      { ...x, user: { ...x.user, type: 'Bot' } },
    ]).length,
    0,
  );
});
test('GitHub pagination reads all pages and never treats errors as an empty vote count', async () => {
  let n = 0;
  const votes = await fetchVotes(repo, async () =>
    ++n === 1
      ? Response.json(Array(100).fill(issue(1)), { headers: { Link: '<test>; rel="next"' } })
      : Response.json([issue(3, 5)]),
  );
  assert.equal(votes[0].stars, 5);
  await assert.rejects(fetchVotes(repo, async () => new Response('', { status: 403 })));
});
