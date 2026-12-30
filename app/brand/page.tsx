'use client';
import { useApp } from '../components/context';
export default function Brand() {
  const { t } = useApp();
  return (
    <section className="page">
      <div className="page-title">
        <h1>{t('品牌标志方案', 'Brand marks')}</h1>
      </div>
      <div className="brand-sheet">
        {['relay', 'pulse', 'reply'].map((m, i) => (
          <article className="panel" key={m}>
            <h3>
              {
                [
                  'A  /  ' + t('交互 H', 'Handoff'),
                  'B  /  ' + t('信号转换', 'Signal'),
                  'C  /  ' + t('双向反馈', 'Feedback'),
                ][i]
              }
            </h3>
            <div className="brand-main">
              <img alt="" width="118" src={'/brand/' + m + '.svg'} />
            </div>
            <div className="wordmark">
              <img alt="" width="38" src={'/brand/' + m + '.svg'} />
              HumanBench
            </div>
            <div className="mono">
              {[40, 24, 16].map((size) => (
                <img key={size} alt="" width={size} src={'/brand/' + m + '.svg'} />
              ))}
            </div>
            <p>
              {
                [
                  t(
                    '圆点代表人，方块代表计算。两笔交接，在留白中构成 H。',
                    'A circle and a square meet to form the H.',
                  ),
                  t('圆润的声波逐步转为离散的数字信号。', 'A voice becomes a digital signal.'),
                  t('两段相向的弧线围绕一个共同的问题。', 'Two turns around one shared question.'),
                ][i]
              }
            </p>
            {i === 0 && (
              <a className="button outline" href="/">
                {t('当前标志 · 查看首页', 'Selected · Home')}
              </a>
            )}
          </article>
        ))}
      </div>
    </section>
  );
}
