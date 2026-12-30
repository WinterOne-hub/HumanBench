import { chromium } from 'playwright-core';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
const out = readFileSync('.pages-work/output', 'utf8').trim();
const base = 'http://127.0.0.1:3241/HumanBench/';
const browser = await chromium.launch({ channel: 'chrome' });
try {
  const p = await browser.newPage();
  p.setDefaultTimeout(6000);
  let limited = false;
  const votes = [],
    errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  await p.route('**/*', (r) => {
    const url = r.request().url();
    if (url.startsWith('https://api.github.com/repos/'))
      return r.fulfill(limited ? { status: 403 } : { json: votes });
    if (url === base + 'ratings.json') return r.fulfill({ json: { asOf: Date.now(), reviews: [] } });
    if (!url.startsWith(base)) return r.abort();
    const path = out + '/' + decodeURIComponent(new URL(url).pathname.slice('/HumanBench/'.length));
    return r.fulfill({ path: path.endsWith('/') ? path + 'index.html' : path }).catch(() => r.abort());
  });
  await p.addInitScript(() => {
    window.open = (url) => {
      window.draft = url;
    };
  });
  const button = (name) => p.getByRole('button', { name, exact: true });
  const link = (name) => p.getByRole('link', { name, exact: true });
  await p.goto(base, { waitUntil: 'networkidle' });
  await link('测试集排名').click();
  await link('GPQA Diamond').click();
  await button('分享').click();
  const share = await p.locator('.auth input').inputValue();
  assert.ok(share.startsWith(base + 'benchmarks') && share.includes('gpqa_diamond'), share);
  await p.goto(share, { waitUntil: 'networkidle' });
  await p.getByRole('heading', { name: 'GPQA Diamond' }).waitFor();
  await p.goto(base + 'model/claude-opus-4-7/', { waitUntil: 'networkidle' });
  const stats = p.locator('.stat-summary');
  const empty = await stats.innerText();
  assert.doesNotMatch(empty, /12,846/);
  await p.locator('.detail-actions .yellow').click();
  await button('5 星').click();
  await p.locator('.use-grid').getByText('编程', { exact: true }).click();
  await p.locator('select[name=channel]').selectOption('0');
  await p.locator('select[name=duration]').selectOption('2');
  await p.locator('[name=paid][value=yes]').check();
  await p.locator('[name=recommend][value=yes]').check();
  await p.locator('textarea').fill('浏览器回归测试。');
  await button('前往 GitHub 确认 ↗').click();
  const url = new URL(await p.evaluate(() => window.draft));
  assert.equal(url.origin + url.pathname, 'https://github.com/WinterOne-hub/HumanBench/issues/new');
  const item = {
    ...Object.fromEntries(url.searchParams),
    number: 1,
    created_at: new Date().toISOString(),
    user: { type: 'User', id: 12, login: 'tester' },
    state: 'open',
  };
  votes.push(item, { ...item, number: 2, body: item.body.replace('浏览器回归测试。', '第二次体验') });
  await p.reload({ waitUntil: 'networkidle' });
  await p.getByText('第二次体验', { exact: true }).waitFor();
  assert.equal(await p.getByText('浏览器回归测试。').count(), 0);
  assert.notEqual(await stats.innerText(), empty);
  votes[1].state = 'closed';
  await p.reload({ waitUntil: 'networkidle' });
  assert.equal(await stats.innerText(), empty);
  limited = true;
  await p.reload({ waitUntil: 'networkidle' });
  await p.getByText(/评分更新于/).waitFor();
  assert.equal(await stats.innerText(), empty);
  assert.deepEqual(errors, []);
  console.log('Pages links, GitHub drafts, vote replacement and withdrawal passed');
} finally {
  await browser.close();
}
