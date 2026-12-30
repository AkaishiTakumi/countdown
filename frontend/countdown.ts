import type { Countdown } from '../shared/types.ts';

export function progressPercent(countdown: Countdown, now: number): number {
  const startsAt = new Date(countdown.startsAt).getTime();
  const targetAt = new Date(countdown.targetAt).getTime();
  if (targetAt <= startsAt) return 100;
  const percent = ((now - startsAt) / (targetAt - startsAt)) * 100;
  return Math.min(100, Math.max(0, percent));
}

export function isFinished(countdown: Countdown, now: number): boolean {
  return now >= new Date(countdown.targetAt).getTime();
}

export function formatRemaining(countdown: Countdown, now: number): string {
  const remainingMs = new Date(countdown.targetAt).getTime() - now;
  if (remainingMs <= 0) return '終了';

  const totalSeconds = Math.floor(remainingMs / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  if (days > 0) return `あと${days}日 ${hours}時間 ${minutes}分 ${seconds}秒`;
  if (hours > 0) return `あと${hours}時間 ${minutes}分 ${seconds}秒`;
  if (minutes > 0) return `あと${minutes}分 ${seconds}秒`;
  return `あと${seconds}秒`;
}

export function formatDateTime(iso: string): string {
  return new Intl.DateTimeFormat('ja-JP', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(iso));
}
