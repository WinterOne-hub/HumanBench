'use client';
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ChevronRight, Search, Star, X } from 'lucide-react';
import { byId, channels, durations, findModels, scenarios, type Entry, type Use } from '@/lib/catalog';
import { Login, Share } from './access';
import { repository, direct } from '@/lib/github';
import { demo } from '@/lib/store';
import { priorWeight } from '@/lib/scoring';
import { useApp } from './context';
import { Logo, SceneName } from './ui';

function Picker({ kind, pick }: { kind: 'search' | 'pick' | 'write'; pick?: (id: string) => void }) {
  const { t, open, selected, toggle } = useApp();
  const [query, setQuery] = useState('');
  const input = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const list = findModels(query).filter((m) => kind !== 'pick' || !selected.includes(m.id));
  function go(id: string) {
    if (pick) return pick(id);
    if (kind === 'pick') toggle(id);
    else router.push('/model/' + id);
    open(null);
  }
  useEffect(() => {
    input.current?.focus();
  }, []);
  return (
    <>
      <label className="search-box">
        <Search size={19} />
        <input
          ref={input}
          placeholder={t('搜索模型或厂商', 'Search models or providers')}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.nativeEvent.isComposing && list[0]) go(list[0].id);
          }}
        />
      </label>
      <div className="choices">
        {list.map((m) => (
          <button key={m.id} onClick={() => go(m.id)}>
            <Logo id={m.id} size={26} />
            {m.name}
            <small>{m.provider}</small>
            <ChevronRight size={16} />
          </button>
        ))}
        {!list.length && <div className="empty">{t('没有匹配的模型', 'No matching models')}</div>}
      </div>
    </>
  );
}
function Rules() {
  const { t } = useApp();
  return (
    <div className="rules">
      {repository && (
        <div className="note">
          {t(
            '以 GitHub 账号 ID 和模型版本去重。每次重新评分请新建一条评价，只统计最新有效提交。关闭最新 Issue 可撤回评分，原文仍在 GitHub 公开可见。日期按提交时间计算。',
            'One rating per GitHub account ID and model. Submit a new issue to replace your vote. Closing the latest issue withdraws it, but its text remains public. Dates use creation time.',
          )}
        </div>
      )}
      {demo && (
        <div className="note">
          {t(
            '当前为演示版。榜单的基础数据由程序模拟，示例短评不参与计分。你自己的评价只保存在这个浏览器，并叠加到本地榜单。',
            'Demo mode. The baseline is simulated. Sample comments do not count as votes. Your ratings are saved in this browser and added to the local rankings.',
          )}
        </div>
      )}
      <h3>{t('一人一票，每个版本独立计分', 'One vote per person, per version')}</h3>
      <p>
        {t(
          '1 到 5 星分别计为 2、4、6、8、10 分。修改评价后，新评分替换旧评分。场景和时间筛选都以最新一次评价为准。',
          'One to five stars convert to 2, 4, 6, 8 and 10 points. Editing replaces the original vote. Filters use the most recent submission.',
        )}
      </p>
      <h3>{t('用户评分怎么算？', 'How is the score calculated?')}</h3>
      <p>
        {t(
          '为减少小样本的偶然性，采用贝叶斯加权。先加入 20 份当前场景与时段下的全站平均分，再与该模型的实际评分一起求平均。没有评分时不上榜。',
          'We use a Bayesian average to reduce small-sample bias. We add 20 votes at the site-wide average for the same use case and period. Unrated models are unranked.',
        )}
      </p>
      <div className="formula">
        {t(
          '（模型总分 + ' + priorWeight + ' × 全站均分）÷（评分人数 + ' + priorWeight + '）',
          '(Sum + ' + priorWeight + ' × site mean) ÷ (Votes + ' + priorWeight + ')',
        )}
      </div>
      <h3>{t('30 天趋势与推荐率', '30-day trend and recommendations')}</h3>
      <p>
        {t(
          '折线固定展示近 30 天每日原始均分，箭头表示末 7 天均分减去首 7 天均分。没有评分的日期留空。推荐率是选择「推荐」的用户占比。所有日期按 UTC 划分。',
          'The line always shows daily raw averages over 30 days. Arrows compare the last seven days with the first seven. Missing days are blank. Recommendation rate is the share of people who would recommend the model. Days use UTC.',
        )}
      </p>
    </div>
  );
}
function Form({ id, back }: { id: string; back: () => void }) {
  const { t, en, reviews, scene, ready, save, signIn, user } = useApp();
  const old = reviews.find((r) => r.model_id === id && r.mine);
  const [stars, rate] = useState(old?.stars ?? 0);
  const [hover, hoverOn] = useState(0);
  const [scenario, setScene] = useState<Use | ''>(old?.scenario ?? (scene === 'all' ? '' : scene));
  const [body, setBody] = useState(old?.body ?? '');
  const [busy, wait] = useState(false);
  const [error, fail] = useState('');
  const rating = [
    t('点击星星打分', 'Choose a rating'),
    t('很差', 'Poor'),
    t('较差', 'Fair'),
    t('一般', 'Average'),
    t('好用', 'Good'),
    t('非常好用', 'Excellent'),
  ];
  return (
    <form
      className="review-form"
      onSubmit={async (e) => {
        e.preventDefault();
        if (direct && !user) {
          await signIn();
          return;
        }
        if (!stars || !scenario) return fail(t('请选择星级和使用场景', 'Choose a rating and a use case'));
        const fd = new FormData(e.currentTarget);
        const value: Entry = {
          model_id: id,
          stars,
          scenario,
          body: body.trim(),
          channel: Number(fd.get('channel')),
          duration: Number(fd.get('duration')),
          recommend: fd.get('recommend') === 'yes',
          paid: fd.get('paid') === 'yes',
          nickname: String(fd.get('nickname') ?? '').trim() || 'Visitor',
        };
        wait(true);
        fail('');
        try {
          await save(id, value);
        } catch (err) {
          if (err instanceof Error && err.message === 'expired') {
            wait(false);
            fail(t('登录已过期，请重新登录，草稿已保留。', 'Sign in again. Your draft is preserved.'));
            return;
          }
          fail(
            t(
              '保存失败，请检查浏览器存储或网络后重试。',
              'Could not save. Check your connection or browser storage.',
            ),
          );
          wait(false);
        }
      }}
    >
      <button type="button" className="chosen" onClick={back}>
        <Logo id={id} size={26} />
        {byId[id].name}
        <small>{t('更换模型', 'Change model')}</small>
      </button>
      <div className="rate-stars" onMouseLeave={() => hoverOn(0)}>
        {[1, 2, 3, 4, 5].map((v) => (
          <button
            key={v}
            type="button"
            aria-label={t(v + ' 星', v + ' stars')}
            aria-pressed={v === stars}
            onMouseEnter={() => hoverOn(v)}
            onClick={() => {
              rate(v);
              fail('');
            }}
          >
            <Star
              size={34}
              strokeWidth={1.6}
              fill="currentColor"
              className={v <= (hover || stars) ? 'gold' : 'pale'}
            />
          </button>
        ))}
        <span>{rating[hover || stars]}</span>
      </div>
      <fieldset>
        <legend>{t('主要使用场景', 'Primary use')}</legend>
        <div className="use-grid">
          {scenarios.slice(1).map((s) => (
            <button
              type="button"
              key={s}
              aria-pressed={s === scenario}
              onClick={() => {
                setScene(s as Use);
                fail('');
              }}
            >
              <SceneName scene={s} />
            </button>
          ))}
        </div>
      </fieldset>
      <div className="pairs">
        {(
          [
            ['channel', t('使用渠道', 'Access'), channels, old?.channel],
            ['duration', t('使用时长', 'Experience'), durations, old?.duration],
          ] as const
        ).map(([key, name, choices, initial]) => (
          <label key={key}>
            {name}
            <select required name={key} defaultValue={initial ?? ''}>
              <option disabled value="">
                {t('请选择', 'Select')}
              </option>
              {choices.map((pair, i) => (
                <option value={i} key={i}>
                  {pair[+en]}
                </option>
              ))}
            </select>
          </label>
        ))}
        {(
          [
            ['paid', t('是否付费', 'Plan'), t('付费', 'Paid'), t('免费', 'Free'), old?.paid],
            [
              'recommend',
              t('会推荐给朋友吗？', 'Recommend it?'),
              t('推荐', 'Yes'),
              t('不推荐', 'No'),
              old?.recommend,
            ],
          ] as const
        ).map(([key, name, yes, no, initial]) => (
          <fieldset key={key}>
            <legend>{name}</legend>
            <div className="binary">
              {[yes, no].map((v, i) => (
                <label key={i}>
                  <input
                    type="radio"
                    required
                    name={key}
                    value={i ? 'no' : 'yes'}
                    defaultChecked={initial === !i}
                  />
                  {v}
                </label>
              ))}
            </div>
          </fieldset>
        ))}
      </div>
      {!demo && !repository && (
        <label>
          {t('公开昵称', 'Public name')}
          <input
            name="nickname"
            maxLength={28}
            required
            defaultValue={old?.nickname ?? reviews.find((r) => r.mine)?.nickname}
          />
        </label>
      )}
      <label>
        {t('使用感受', 'Your experience')} <small>{t('选填', 'Optional')}</small>
        <textarea
          value={body}
          maxLength={repository ? 650 : 2000}
          rows={3}
          onChange={(e) => setBody(e.target.value)}
          placeholder={t(
            '用它做了什么？哪里省心，哪里还得返工？',
            'What did you try? What worked and what needed another pass?',
          )}
        />
      </label>
      {repository && (
        <p className="note">
          {direct
            ? t(
                '发布后将以你的 GitHub 账号创建公开 Issue，包含评分、使用信息和评语。请勿填写隐私信息。',
                'Publishing creates a public GitHub issue with your rating, usage details and comment. Do not include private information.',
              )
            : t(
                '下一步会打开 GitHub。确认提交 Issue 后，你的账号、评分、使用信息和评语将公开。请勿填写隐私信息。',
                'Confirm the issue on GitHub. Your username, rating, usage details and comment will be public. Do not include personal data.',
              )}
        </p>
      )}
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <div className="form-foot">
        <span>
          {repository
            ? direct && user
              ? '@' + user
              : t('仅需 GitHub 账号', 'GitHub account only')
            : demo
              ? t('演示版，仅保存在本机', 'Demo · Saved on this device')
              : t('评价将公开展示', 'Reviews are public')}
        </span>
        <button
          className="button yellow"
          formNoValidate={direct && !user}
          disabled={busy || (!repository && !ready)}
        >
          {busy
            ? '…'
            : repository
              ? direct
                ? user
                  ? t('发布评价', 'Publish review')
                  : t('GitHub 登录', 'Sign in with GitHub')
                : t('前往 GitHub 确认 ↗', 'Continue on GitHub ↗')
              : old
                ? t('保存修改', 'Save changes')
                : demo
                  ? t('保存评价', 'Save review')
                  : t('发布评价', 'Publish review')}
        </button>
      </div>
    </form>
  );
}
function Dialog() {
  const { modal, open, t, save, reviews } = useApp();
  const ref = useRef<HTMLDialogElement>(null);
  const [id, pick] = useState(modal?.kind === 'write' ? modal.id : undefined);
  const [failed, error] = useState(false);
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    document.body.style.overflow = 'hidden';
    return () => {
      dialog.close();
      document.body.style.overflow = '';
    };
  }, []);
  if (!modal) return null;
  const title = {
    share: t('分享页面', 'Share page'),
    rules: t('评分规则', 'How scoring works'),
    search: t('搜索模型', 'Find a model'),
    pick: t('添加对比模型', 'Add a model'),
    write: !id
      ? t('选择要评价的模型', 'Choose a model to review')
      : reviews.some((r) => r.mine && r.model_id === id)
        ? t('修改评价', 'Edit review')
        : t('写评价', 'Write a review'),
    delete: t('删除评价？', 'Delete review?'),
    login: t('登录 HumanBench', 'Sign in to HumanBench'),
  }[modal.kind];
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={() => open(null)}
      onClick={(e) => {
        if (e.target === e.currentTarget) open(null);
      }}
    >
      <div className="dialog-body">
        <div className="dialog-title">
          <h2>{title}</h2>
          <button aria-label={t('关闭', 'Close')} onClick={() => open(null)}>
            <X size={20} />
          </button>
        </div>
        {modal.kind === 'share' ? (
          <Share />
        ) : modal.kind === 'rules' ? (
          <Rules />
        ) : modal.kind === 'login' ? (
          <Login />
        ) : modal.kind === 'delete' ? (
          <div className="auth">
            <p>
              {byId[modal.id].name}{' '}
              {t(
                '的评分、文字和历史记录将一并删除。',
                'and all previous versions of this review will be removed.',
              )}
            </p>
            <button className="button danger" onClick={() => save(modal.id, null).catch(() => error(true))}>
              {t('确认删除', 'Delete permanently')}
            </button>
            {failed && <p>{t('删除失败，请稍后重试', 'Unable to delete. Try again.')}</p>}
          </div>
        ) : modal.kind === 'write' && id ? (
          <Form id={id} back={() => pick(undefined)} />
        ) : (
          <Picker kind={modal.kind} pick={modal.kind === 'write' ? pick : undefined} />
        )}
      </div>
    </dialog>
  );
}
export function Modals() {
  const { modal } = useApp();
  return modal ? <Dialog key={modal.kind} /> : null;
}
