'use client';
import { useState } from 'react';
import { usePathname } from 'next/navigation';
import { demo, supabase } from '@/lib/store';
import { repository } from '@/lib/github';
import { byId } from '@/lib/catalog';
import { useApp } from './context';
export function Share() {
  const path = usePathname().replace(/\/$/, '') || '/';
  const { selected, scene, range, t } = useApp();
  const [copied, set] = useState(false);
  const url = new URL(location.pathname, location.origin);
  if (path === '/benchmarks' || path.startsWith('/benchmarks/')) {
    const q = new URLSearchParams(location.search);
    const set = q.get('set');
    if (q.has('both')) url.searchParams.set('both', q.get('both') === '1' ? '1' : '0');
    if (q.get('sort') === 'human') url.searchParams.set('sort', 'human');
    if (set && /^[a-z0-9_]+$/.test(set)) url.searchParams.set('set', set);
  }
  if (path === '/compare') url.searchParams.set('models', selected.join(','));
  if (path === '/') {
    url.searchParams.set('scene', scene);
    url.searchParams.set('range', String(range));
    if (document.querySelector('.modes button:nth-child(2)[aria-pressed=true]'))
      url.searchParams.set('latest', '1');
    else if (repository) url.searchParams.set('rated', '1');
  }
  const names =
    path === '/compare' ? selected.map((id) => byId[id].name).join(' vs ') : byId[path.split('/')[2]]?.name;
  const title =
    'HumanBench · ' +
    (names ||
      (path === '/benchmarks' || path.startsWith('/benchmarks/') ? t('测试集排名', 'Benchmarks') : '') ||
      t('AI 模型口碑榜', 'AI model rankings')) +
    (demo ? t('（演示）', ' (Demo)') : '');
  const link = encodeURIComponent(url.href),
    text = encodeURIComponent(title);
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
  return (
    <div className="auth">
      <strong>{title}</strong>
      {local && (
        <div className="note">
          {t(
            '本机预览地址只能在这台电脑上打开。部署后即可分享公开链接。',
            'This address works only on this computer. Deploy for public sharing.',
          )}
        </div>
      )}
      <input readOnly onClick={(e) => e.currentTarget.select()} value={url.href} />
      <button
        className="button yellow"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(url.href);
            set(true);
          } catch {
            document.querySelector<HTMLInputElement>('.auth input')?.select();
          }
        }}
      >
        {copied ? t('已复制', 'Copied') : t('复制链接', 'Copy link')}
      </button>
      {navigator.share && (
        <button
          className="button outline"
          onClick={() => navigator.share({ title, url: url.href }).catch(() => {})}
        >
          {t('系统分享', 'Share via device')}
        </button>
      )}
      <div className="auth-grid">
        {Object.entries({
          X: 'https://twitter.com/intent/tweet?url=' + link + '&text=' + text,
          LinkedIn: 'https://www.linkedin.com/sharing/share-offsite/?url=' + link,
          [t('微博', 'Weibo')]: 'https://service.weibo.com/share/share.php?url=' + link + '&title=' + text,
          Telegram: 'https://t.me/share/url?url=' + link + '&text=' + text,
        }).map(([name, href]) => (
          <a key={name} className="button outline" target="_blank" rel="noreferrer" href={href}>
            {name}
          </a>
        ))}
      </div>
    </div>
  );
}
export function Login() {
  const { t, open } = useApp();
  const [phone, mode] = useState(false),
    [sent, send] = useState(false),
    [contact, update] = useState(''),
    [busy, wait] = useState(false),
    [msg, info] = useState('');
  const providers = {
    google: 'Google',
    github: 'GitHub',
    x: 'X',
    discord: 'Discord',
    linkedin_oidc: 'LinkedIn',
    facebook: 'Facebook',
  };
  async function submit(provider?: keyof typeof providers, code?: string) {
    if (!supabase || busy) return;
    wait(true);
    info('');
    try {
      const redirectTo = location.origin + location.pathname;
      if (provider) {
        const { error } = await supabase.auth.signInWithOAuth({ provider, options: { redirectTo } });
        if (error) throw error;
      } else if (phone && sent) {
        const { error } = await supabase.auth.verifyOtp({ phone: contact, token: code!, type: 'sms' });
        if (error) throw error;
        open(null);
      } else {
        const { error } = await supabase.auth.signInWithOtp(
          phone ? { phone: contact } : { email: contact, options: { emailRedirectTo: redirectTo } },
        );
        if (error) throw error;
        send(true);
      }
    } catch {
      info(
        t(
          '登录未完成，请检查服务配置、联系方式或验证码。',
          'Check provider settings, contact details or code.',
        ),
      );
    } finally {
      wait(false);
    }
  }
  return (
    <div className="auth">
      {demo && (
        <div className="note">
          {t(
            '这是登录界面预览。当前未连接认证服务，不会发送验证码或跳转授权。',
            'Preview only. No verification messages or redirects.',
          )}
        </div>
      )}
      <div className="auth-grid">
        {(Object.keys(providers) as (keyof typeof providers)[]).map((key) => (
          <button
            key={key}
            className="button outline"
            disabled={!supabase || busy}
            onClick={() => submit(key)}
          >
            {providers[key]}
          </button>
        ))}
      </div>
      <div className="modes">
        {[t('邮箱登录', 'Email'), t('手机号登录', 'Phone')].map((v, i) => (
          <button
            key={v}
            aria-pressed={phone === !!i}
            onClick={() => {
              mode(!!i);
              update('');
              send(false);
              info('');
            }}
          >
            {v}
          </button>
        ))}
      </div>
      <form
        className="auth"
        onSubmit={(e) => {
          e.preventDefault();
          submit(undefined, String(new FormData(e.currentTarget).get('code')));
        }}
      >
        <input
          required
          disabled={demo || sent}
          type={phone ? 'tel' : 'email'}
          value={contact}
          pattern={phone ? '[+][1-9][0-9]{6,14}' : undefined}
          onChange={(e) => update(e.target.value.trim())}
          placeholder={
            phone ? t('含国家码，如 +86…', 'Phone with country code') : t('邮箱地址', 'Email address')
          }
        />
        {sent &&
          (phone ? (
            <input
              required
              name="code"
              inputMode="numeric"
              autoComplete="one-time-code"
              placeholder={t('短信验证码', 'SMS code')}
            />
          ) : (
            <p>{t('请在本浏览器中打开邮件内的登录链接。', 'Open the link in your email in this browser.')}</p>
          ))}
        {(!sent || phone) && (
          <button disabled={!supabase || busy} className="button yellow">
            {phone
              ? sent
                ? t('验证并登录', 'Verify')
                : t('发送短信验证码', 'Send SMS code')
              : t('发送登录链接', 'Send sign-in link')}
          </button>
        )}
        {msg && <p role="alert">{msg}</p>}
      </form>
      {sent && <button onClick={() => send(false)}>{t('重新填写', 'Start over')}</button>}
    </div>
  );
}
