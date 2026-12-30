import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';
const b = await chromium.launch({ channel: 'chrome', headless: true });
mkdirSync('.test-output', { recursive: true });
for (const arg of process.argv.slice(2)) {
  const [w, path = '/', file = w, h = 990, lang = 'zh'] = arg.split(',');
  const page = await b.newPage({ viewport: { width: +w, height: +h }, deviceScaleFactor: 1 });
  page.on('pageerror', (e) => console.log('error', e.message));
  page.on('console', (e) => {
    if (e.type() === 'error') console.log(e.text().slice(0, 3200));
  });
  if (lang === 'en') await page.addInitScript(() => localStorage.setItem('hb_lang', 'en'));
  await page.goto((process.env.BASE_URL || 'http://127.0.0.1:3240') + path, { waitUntil: 'networkidle' });
  await page.screenshot({ path: '.test-output/' + file + '.png' });
  await page.close();
}
await b.close();
