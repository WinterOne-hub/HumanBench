// Runs in a disposable browser context. Requires the local demo and Chrome.
import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';

const base = process.env.BASE_URL || 'http://127.0.0.1:3240';
assert.ok(['localhost', '127.0.0.1'].includes(new URL(base).hostname));
mkdirSync('.test-output', { recursive: true });
const b = await chromium.launch({ channel: 'chrome', headless: true });
const errors = [];
const p = await b.newPage({ viewport: { width: 1440, height: 990 } });
p.setDefaultTimeout(9000);
p.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text().slice(0, 700));
});
p.on('pageerror', (e) => errors.push(e.message));
const button = (name) => p.getByRole('button', { name, exact: true });
const link = (name) => p.getByRole('link', { name, exact: true });
const snap = async (name) => p.screenshot({ path: '.test-output/' + name + '.png', animations: 'disabled' });
const first = p.locator('tbody tr').filter({ hasText: 'Claude Opus 4.7' });
const fit = async () =>
  assert.equal(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
    true,
    'horizontal overflow on ' + p.url(),
  );
try {
  await p.goto(base, { waitUntil: 'networkidle' });
  await button('演示数据').click();
  await p.getByText('评分规则', { exact: true }).first().waitFor();
  await p.keyboard.press('Escape');
  await snap('home');
  await link('测试集排名').click();
  await p.locator('.bench-table tbody tr').first().waitFor();
  await snap('benchmarks');
  const count = await p.locator('.bench-table tbody tr').count();
  await p.getByRole('checkbox').uncheck();
  await p.waitForFunction((n) => document.querySelectorAll('.bench-table tbody tr').length > n, count);
  await link('GPQA Diamond').click();
  await p.getByRole('heading', { name: 'GPQA Diamond' }).waitFor();
  await button('用户评分').click();
  await p.waitForURL(/sort=human/);
  await button('分享').click();
  assert.deepEqual(Object.fromEntries(new URL(await p.locator('.auth input').inputValue()).searchParams), {
    set: 'gpqa_diamond',
    both: '0',
    sort: 'human',
  });
  await p.keyboard.press('Escape');
  await link('模型榜单').click();
  await button('最新收录').click();
  assert.ok(
    await p
      .locator('td.name small')
      .first()
      .innerText()
      .then((t) => t.includes('202')),
  );
  await button('分享').click();
  assert.match(await p.locator('.auth input').inputValue(), /latest=1/);
  await p.keyboard.press('Escape');
  await button('口碑排名').click();
  await button('登录预览').click();
  await button('手机号登录').click();
  assert.ok(await p.locator('input[type=tel]').isDisabled());
  await snap('auth');
  await p.keyboard.press('Escape');
  await fit();
  assert.match(await first.innerText(), /12,846/);
  await button('科研').click();
  assert.doesNotMatch(await first.innerText(), /12,846/);
  await p.locator('.section-head select').selectOption('7');
  await button('评分人数').click();
  const numbers = (await p.locator('td.total-col').allTextContents()).map((s) =>
    Number(s.replaceAll(',', '')),
  );
  assert.equal(Math.max(...numbers), numbers[0]);
  await button('综合').click();
  await p.locator('.section-head select').selectOption('0');
  await p.locator('.expand').click();
  assert.ok((await p.locator('tbody tr').count()) >= 93);
  await button('加入对比 GPT-5.5').click();
  await button('加入对比 Gemini 3.1 Pro').click();
  await link('开始对比').click();
  await p.locator('.comparison').first().waitFor();
  assert.match(await p.locator('.comparison thead').first().innerText(), /Gemini 3.1 Pro/);
  await button('添加模型').click();
  await p.locator('.choices button').first().click();
  await button('添加模型').click();
  await p.locator('.choices button').first().click();
  assert.equal(await p.locator('.remove').count(), 4);
  assert.equal(await p.locator('.bp tbody tr').count(), 8);
  await snap('four');
  await button('移除 GPT-5.5').click();
  await link('模型榜单').click();
  await button('清空').click();
  await p.keyboard.press('Control+k');
  await p.locator('.search-box input').fill('Claude Opus 4.7');
  await p.locator('.search-box input').press('Enter');
  await p.waitForURL('**/model/claude-opus-4-7');
  await p.locator('.plot').hover();
  await p.locator('.cross').waitFor();
  await p.locator('.detail-actions .yellow').click();
  await button('5 星').click();
  await p.locator('.use-grid').getByText('编程', { exact: true }).click();
  await p.locator('select[name=channel]').selectOption('0');
  await p.locator('select[name=duration]').selectOption('2');
  await p.locator('[name=paid][value=yes]').check();
  await p.locator('[name=recommend][value=yes]').check();
  await p.locator('textarea').fill('浏览器回归测试。');
  await snap('form');
  await button('保存评价').click();
  await p.getByText('浏览器回归测试。', { exact: true }).waitFor();
  assert.match(await p.locator('.stat-summary').innerText(), /12,847/);
  await p.reload({ waitUntil: 'networkidle' });
  await p.getByText('浏览器回归测试。', { exact: true }).waitFor();
  await button('修改评价').click();
  await button('3 星').click();
  await p.locator('textarea').fill('第二次体验');
  await button('保存修改').click();
  await p.getByText('第二次体验', { exact: true }).waitFor();
  assert.match(await p.locator('.stat-summary').innerText(), /12,847/);
  await link('我的评价').click();
  await p.waitForURL('**/me');
  await p.locator('summary').filter({hasText:'历史版本'}).click();
  await p.getByText('浏览器回归测试。', { exact: true }).waitFor();
  await button('删除').click();
  await button('确认删除').click();
  await button('写下第一条').waitFor();
  assert.equal(await p.locator('summary').count(), 0);
  await link('评价广场').click();
  await p.locator('.feed-controls').waitFor();
  await p.locator('.feed-controls select').first().selectOption('code');
  assert.ok((await p.locator('.feed article').count()) > 0);
  await button('Switch to English').click();
  await link('Rankings').click();
  await p.locator('.ranking').waitFor();
  await snap('en');
  for (const width of [320, 360, 390, 620, 768, 800, 1024, 1152, 1366]) {
    await p.setViewportSize({ width, height: 844 });
    await fit();
  }
  await p.setViewportSize({ width: 390, height: 844 });
  await button('切换到中文').click();
  await snap('phone');
  await button('写评价').click();
  await p.locator('.choices button').first().click();
  await snap('phone-form');
  await p.keyboard.press('Escape');
  await first.locator('.name a').click();
  await p.locator('.stat-summary').waitFor();
  assert.match(await p.locator('.stat-summary').innerText(), /12,846/);
  await fit();
  assert.equal(await p.locator('.bp tbody tr').count(), 8);
  await snap('phone-detail');
  await link('模型对比').click();
  await p.locator('.comparison').first().waitFor();
  await fit();
  await snap('phone-compare');
  assert.deepEqual(errors, []);
  console.log(
    'PASS · sorting, filters, comparison, search, chart, rating, edit, reload, history, deletion, locale and responsive layouts',
  );
} catch (e) {
  await snap('failure');
  console.log(errors);
  throw e;
} finally {
  await b.close();
}
