import { cpSync, mkdirSync, mkdtempSync, writeFileSync, readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
import { normalize } from '../lib/live.ts';
import { snapshot } from '../lib/snapshot.ts';
const repo = process.env.GITHUB_REPOSITORY || process.argv[2] || 'WinterOne-hub/HumanBench';
if (!/^[a-zA-Z0-9-]+\/[a-zA-Z0-9._-]+$/.test(repo)) throw Error('Expected owner/repo');
const [user, slug] = repo.split('/');
const base =
  process.env.PAGES_BASE ?? (slug.toLowerCase() === user.toLowerCase() + '.github.io' ? '' : '/' + slug);
if (!/^([/][\w.-]+)?$/.test(base)) throw Error('Invalid base path');
mkdirSync('.pages-work', { recursive: true });
const cwd = mkdtempSync('.pages-work/build-');
const dest = resolve(cwd);
const target = resolve('node_modules/next/dist/bin/next');
const env = {
  ...process.env,
  NEXT_PUBLIC_HB_REPO: repo,
  NEXT_PUBLIC_HB_AUTH: '0',
  HB_ORIGIN: '',
  NEXT_PUBLIC_HB_BASE: base,
  NEXT_PUBLIC_SUPABASE_URL: '',
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: '',
  NEXT_PUBLIC_HB_DATE: 'snapshot',
  NEXT_TELEMETRY_DISABLED: '1',
};
for (const file of ['app', 'lib', 'public', 'tsconfig.json', 'package.json', 'next.config.ts'])
  cpSync(file, resolve(dest, file), {
    recursive: true,
    filter: (src) => !['app/api', 'app/brand', 'app/me'].includes(src),
  });
const run = (cmd, args) => execFileSync(cmd, args, { cwd, env, stdio: 'inherit' });
if (process.argv.includes('--sync')) {
  const download = (url, name) =>
    run('curl', ['-fsSL', '--retry', '3', '--max-time', '90', '--max-filesize', '52428800', url, '-o', name]);
  const local = process.env.HB_FIXTURES;
  if (local) {
    for (const file of ['models.json', 'epoch.zip']) cpSync(resolve(local, file), resolve(cwd, file));
  } else {
    download('https://openrouter.ai/api/v1/models', 'models.json');
    download('https://epoch.ai/data/benchmark_data.zip', 'epoch.zip');
  }
  const fresh = normalize(JSON.parse(readFileSync(resolve(cwd, 'models.json'), 'utf8')).data);
  if (!fresh.length) throw Error('No models received');
  const items = [...new Map([...snapshot, ...fresh].map((m) => [m.id, m])).values()];
  writeFileSync(
    resolve(cwd, 'lib/snapshot.ts'),
    'export const snapshot = ' + JSON.stringify(items) + ' as const;\n',
  );
  run('python3', [resolve('scripts/epoch.py'), 'epoch.zip']);
  env.NEXT_PUBLIC_HB_DATE = new Date().toISOString().slice(0, 10);
}
run(process.execPath, [target, 'build', '--webpack']);
writeFileSync(resolve(cwd, 'out/.nojekyll'), '');
console.log('Pages artifact: ' + cwd + '/out');
writeFileSync('.pages-work/output', cwd + '/out');
if (process.env.GITHUB_OUTPUT)
  writeFileSync(process.env.GITHUB_OUTPUT, 'site=' + cwd + '/out\n', { flag: 'a' });
