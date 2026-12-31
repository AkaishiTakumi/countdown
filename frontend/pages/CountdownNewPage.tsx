import type { FormEvent } from 'react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import type { CountdownVisibility } from '../../shared/types.ts';
import { createCountdown } from '../api.ts';

function toLocalInputValue(date: Date): string {
  const pad = (value: number) => String(value).padStart(2, '0');
  return (
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
    + `T${pad(date.getHours())}:${pad(date.getMinutes())}`
  );
}

export function CountdownNewPage() {
  const navigate = useNavigate();
  const [title, setTitle] = useState('');
  const [visibility, setVisibility] = useState<CountdownVisibility>('personal');
  const [startsAt, setStartsAt] = useState(() => toLocalInputValue(new Date()));
  const [targetAt, setTargetAt] = useState(() =>
    toLocalInputValue(new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)),
  );
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      const created = await createCountdown({
        title: title.trim(),
        visibility,
        startsAt: new Date(startsAt).toISOString(),
        targetAt: new Date(targetAt).toISOString(),
      });
      navigate(`/countdowns/${created.id}`);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : '作成に失敗した');
      setSubmitting(false);
    }
  }

  return (
    <main className='page'>
      <p>
        <Link to='/'>← 一覧へ戻る</Link>
      </p>
      <h1>カウントダウンを作成</h1>

      <form
        className='form'
        onSubmit={handleSubmit}
      >
        <label>
          名前
          <input
            value={title}
            onChange={event => setTitle(event.target.value)}
            maxLength={100}
            required
          />
        </label>

        <fieldset>
          <legend>公開範囲</legend>
          <label className='radio'>
            <input
              type='radio'
              name='visibility'
              checked={visibility === 'personal'}
              onChange={() => setVisibility('personal')}
            />
            個人（自分だけ）
          </label>
          <label className='radio'>
            <input
              type='radio'
              name='visibility'
              checked={visibility === 'shared'}
              onChange={() => setVisibility('shared')}
            />
            共通（全員が見られる）
          </label>
        </fieldset>

        <label>
          開始日時
          <input
            type='datetime-local'
            value={startsAt}
            onChange={event => setStartsAt(event.target.value)}
            required
          />
        </label>

        <label>
          目標日時
          <input
            type='datetime-local'
            value={targetAt}
            onChange={event => setTargetAt(event.target.value)}
            required
          />
        </label>

        {error && <p className='error'>{error}</p>}

        <button
          type='submit'
          disabled={submitting}
        >
          {submitting ? '作成中…' : '作成する'}
        </button>
      </form>
    </main>
  );
}
