import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import type { Countdown, User } from '../../shared/types.ts';
import { deleteCountdown, fetchCountdown, fetchCurrentUser } from '../api.ts';
import { Confetti } from '../components/Confetti.tsx';
import {
  formatDateTime,
  formatRemaining,
  isFinished,
  progressPercent,
} from '../countdown.ts';
import { useNow } from '../hooks/useNow.ts';

export function CountdownDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const now = useNow();
  const [countdown, setCountdown] = useState<Countdown | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    fetchCountdown(id)
      .then(setCountdown)
      .catch((caught: unknown) => {
        setError(caught instanceof Error ? caught.message : '読み込みに失敗した');
      });
    fetchCurrentUser()
      .then(setUser)
      .catch(() => setUser(null));
  }, [id]);

  async function handleDelete() {
    if (!countdown) return;
    if (!window.confirm(`「${countdown.title}」を削除するか。`)) return;
    await deleteCountdown(countdown.id);
    navigate('/');
  }

  if (error) {
    return (
      <main className='page'>
        <p className='error'>{error}</p>
        <Link to='/'>一覧へ戻る</Link>
      </main>
    );
  }

  if (!countdown) {
    return (
      <main className='page'>
        <p>読み込み中…</p>
      </main>
    );
  }

  const finished = isFinished(countdown, now);
  const percent = progressPercent(countdown, now);

  return (
    <main className='page detail'>
      {finished && <Confetti />}
      <p>
        <Link to='/'>← 一覧へ戻る</Link>
      </p>
      <h1>{countdown.title}</h1>
      <p className='detail-remaining'>
        {finished ? '時間になった。' : formatRemaining(countdown, now)}
      </p>
      <div
        className='progress large'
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
        {formatDateTime(countdown.startsAt)} から {formatDateTime(countdown.targetAt)}{' '}
        まで
      </p>
      <p className='meta'>
        {countdown.visibility === 'shared' ? '共通' : '個人'}・{countdown.ownerName}
      </p>
      {user?.id === countdown.ownerId && (
        <button
          type='button'
          className='danger'
          onClick={handleDelete}
        >
          削除する
        </button>
      )}
    </main>
  );
}
