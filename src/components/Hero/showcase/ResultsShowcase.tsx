'use client';

import { useT } from '@/lib/i18n-client';
import { useClientValue } from '@/utils/clientValue';

const subscribeMinute = (onChange: () => void) => {
  const timer = setInterval(onChange, 5000);

  return () => clearInterval(timer);
};

const minuteNow = () => Math.floor(Date.now() / 60_000);

/** Minutes of the day in a time zone (the visitor's own when none is given). */
const minutesIn = (date: Date, timeZone?: string) => {
  const parts = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone })
    .formatToParts(date);
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value);

  return get('hour') * 60 + get('minute');
};

const KyivTime = () => {
  const t = useT();
  const minute = useClientValue(subscribeMinute, minuteNow, 0);
  const now = new Date(minute * 60_000);
  const kyiv = minutesIn(now, 'Europe/Kyiv');
  // −12…+12 h, whatever side of midnight each clock is on.
  const ahead = ((kyiv - minutesIn(now) + 36 * 60) % (24 * 60) - 12 * 60) / 60;
  const h = Math.abs(ahead);
  const diff = ahead === 0 ? t('res_time_same') : t(ahead > 0 ? 'res_time_ahead' : 'res_time_behind', { h });
  const angle = (m: number, turn: number) => `rotate(${(m / turn) * 360} 50 50)`;

  return (
    <div className="glass widget widget-time">
      <svg viewBox="0 0 100 100" aria-hidden className="widget-clock">
        <circle cx="50" cy="50" r="47" />
        {Array.from({ length: 12 }, (_, i) => <path key={i} d="M50 8v6" transform={`rotate(${i * 30} 50 50)`} />)}
        <path className="hand" d="M50 53V28" transform={angle(kyiv, 720)} />
        <path className="hand hand--long" d="M50 55V16" transform={angle(kyiv % 60, 60)} />
      </svg>
      <p>
        <b>{t('res_time_city')} {minute ? `${String(Math.floor(kyiv / 60)).padStart(2, '0')}:${String(kyiv % 60).padStart(2, '0')}` : ''}</b>
        {minute ? diff : ' '}
      </p>
    </div>
  );
};

/** One Lighthouse category: solid to 95, then the 95 to 100 range. */
const Ring = ({ label }: { label: string }) => (
  <li>
    <svg viewBox="0 0 44 44" aria-hidden>
      <circle cx="22" cy="22" r="18" pathLength={100} className="ring-range" />
      <circle cx="22" cy="22" r="18" pathLength={100} className="ring-sure" />
    </svg>
    {label}
  </li>
);

/** Results of commercial work as home-screen widgets. Every bar and ring is drawn to scale. */
const ResultsShowcase = () => {
  const t = useT();

  return (
    <section aria-label={t('res_label')} className="show show-results">
      <div className="glass widget widget-lh">
        <p><b className="widget-big">{t('res_lh_value')}</b>{t('res_lh_text')}</p>
        <ul>{[1, 2, 3, 4].map((n) => <Ring key={n} label={t(`res_lh_${n}`)} />)}</ul>
      </div>

      <div className="glass widget widget-rel">
        <p>{t('res_rel_text')}</p>
        <dl>
          <div><dt style={{ width: '100%' }} /><dd>{t('res_rel_before')}</dd></div>
          <div data-now><dt style={{ width: `${(5 / 60) * 100}%` }} /><dd>{t('res_rel_after')}</dd></div>
        </dl>
      </div>

      <div className="glass widget"><p><b className="widget-big">{t('job_hys_m2_value')}</b>{t('job_hys_m2_label')}</p></div>
      <div className="glass widget"><p><b className="widget-big">{t('res_sync_value')}</b>{t('res_sync_text')}</p></div>

      <div className="glass widget widget-mig">
        <p><b>{t('res_mig_value')}</b>{t('res_mig_text')}</p>
        <span aria-hidden><s /><s /><s /></span>
      </div>

      <KyivTime />
    </section>
  );
};

export default ResultsShowcase;
