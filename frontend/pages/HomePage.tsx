import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import type { Countdown, CountdownVisibility, User } from '../../shared/types.ts';
import { fetchCountdowns, fetchCurrentUser, logout } from '../api.ts';
import { CountdownCard } from '../components/CountdownCard.tsx';
import { useNow } from '../hooks/useNow.ts';

export function HomePage() {
  const now = useNow();
  const [user, setUser] = useState<User | null>(null);
  const [visibility, setVisibility] = useState<CountdownVisibility>('shared');
  const [countdowns, setCountdowns] = useState<Countdown[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchCurrentUser()
      .then(setUser)
      .catch(() => setUser(null));
  }, []);

  useEffect(() => {
    setLoading(true);
    setError(null);
    fetchCountdowns(visibility)
      .then(setCountdowns)
      .catch((caught: unknown) => {
        setCountdowns([]);
        setError(caught instanceof Error ? caught.message : '読み込みに失敗した');
      })
      .finally(() => setLoading(false));
  }, [visibility]);

  async function handleLogout() {
    await logout();
    setUser(null);
    setVisibility('shared');
  }

  return (
    <main className='page'>
      <header className='page-header'>
        <h1>Countdown</h1>
        <div className='header-actions'>
          {user ?
            <>
              <span>{user.displayName}</span>
              <Link
                className='button'
                to='/countdowns/new'
              >
                新規作成
              </Link>
              <button
                type='button'
                onClick={handleLogout}
              >
                ログアウト
              </button>
            </>
          : <a
              className='button'
              href='/auth/github'
            >
              GitHubでログイン
            </a>
          }
        </div>
      </header>

      <div
        className='tabs'
        role='tablist'
      >
        <button
          type='button'
          role='tab'
          aria-selected={visibility === 'shared'}
          className={visibility === 'shared' ? 'tab active' : 'tab'}
          onClick={() => setVisibility('shared')}
        >
          共通
        </button>
        <button
          type='button'
          role='tab'
          aria-selected={visibility === 'personal'}
          className={visibility === 'personal' ? 'tab active' : 'tab'}
          onClick={() => setVisibility('personal')}
          disabled={!user}
        >
          個人
        </button>
      </div>

      {loading && <p>読み込み中…</p>}
      {error && <p className='error'>{error}</p>}
      {!loading && !error && countdowns.length === 0 && (
        <p>カウントダウンはまだない。</p>
      )}

      <div className='card-list'>
        {countdowns.map(countdown => (
          <CountdownCard
            key={countdown.id}
            countdown={countdown}
            now={now}
          />
        ))}
      </div>
    </main>
  );
}
