// How long ago a moment was, said in the largest whole unit under a day: none past a day, when its
// date says it better. A moment a little ahead of the clock (a server's clock ahead of the reader's) is now.

export interface Ago {
  unit: 'now' | 'minutes' | 'hours';
  count: number;
}

const [MINUTE, HOUR, DAY] = [60_000, 3_600_000, 86_400_000];

export function agoOf(then: number, now: number): Ago | null {
  const past = Math.max(0, now - then);
  if (past >= DAY) return null;
  if (past >= HOUR) return { unit: 'hours', count: Math.floor(past / HOUR) };
  if (past >= MINUTE) return { unit: 'minutes', count: Math.floor(past / MINUTE) };
  return { unit: 'now', count: 0 };
}
