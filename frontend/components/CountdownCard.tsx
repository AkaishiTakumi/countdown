import { Link } from 'react-router';
import type { Countdown } from '../../shared/types.ts';
import { formatDateTime, formatRemaining, progressPercent } from '../countdown.ts';

interface Props {
  countdown: Countdown;
  now: number;
}

export function CountdownCard({ countdown, now }: Props) {
  const percent = progressPercent(countdown, now);

  return (
    <Link
      className='card'
      to={`/countdowns/${countdown.id}`}
    >
      <div className='card-header'>
        <h2>{countdown.title}</h2>
        <span className='badge'>
          {countdown.visibility === 'shared' ? '共通' : '個人'}
        </span>
      </div>
      <p className='remaining'>{formatRemaining(countdown, now)}</p>
      <div
        className='progress'
        role='progressbar'
        aria-valuenow={Math.round(percent)}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div
          className='progress-bar'
          style={{ width: `${percent}%` }}
        />
      </div>
      <p className='meta'>
        {formatDateTime(countdown.targetAt)} まで・{countdown.ownerName}
      </p>
    </Link>
  );
}
