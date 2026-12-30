'use client';
import { InfoTag, Mark } from '../components/ui';
import { useApp } from '../components/context';
import { Feed } from '../components/reviews';
export default function Page() {
  const { t } = useApp();
  return (
    <section className="page narrow">
      <div className="page-title">
        <h1>
          <Mark type="chat" />
          {t('评价广场', 'Reviews')}
        </h1>
        <InfoTag />
      </div>
      <Feed />
    </section>
  );
}
