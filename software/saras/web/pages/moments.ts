// Pure: the moments a board highlights what changed since, and when each is from a given time: when
// the member last looked, a span of the clock back, or the start of today or of yesterday, local time.

/** The moments offered, each by how far back it goes. */
export const MOMENTS = ['looked', '15m', '1h', '4h', 'today', 'yesterday', '7d'] as const;
export type Moment = (typeof MOMENTS)[number];

export const MINUTE = 60_000;
const SPANS: Partial<Record<Moment, number>> = { '15m': 15 * MINUTE, '1h': 60 * MINUTE, '4h': 240 * MINUTE, '7d': 7 * 1440 * MINUTE };

/** When a moment is, from `now`: when they last looked (`looked`, none before the server told it), a span back, or the start of today or of yesterday. */
export function momentAt(moment: Moment, now: Date, looked?: Date): Date | undefined {
  if (moment === 'looked') return looked;
  const span = SPANS[moment];
  if (span) return new Date(now.getTime() - span);
  const day = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return moment === 'yesterday' ? new Date(day.getFullYear(), day.getMonth(), day.getDate() - 1) : day;
}

/** The moments of the clock, the shortest back first. */
const OF_THE_CLOCK: Moment[] = ['15m', '1h', '4h', 'today', 'yesterday', '7d'];

/** The shortest moment of the clock that goes back as far as a time, from `now`: the last 7 days when none does. */
export const covering = (at: Date, now: Date): Moment => OF_THE_CLOCK.find((m) => (momentAt(m, now)?.getTime() ?? 0) <= at.getTime()) ?? '7d';
