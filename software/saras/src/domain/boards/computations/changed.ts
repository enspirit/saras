// Pure: since when each board of the menu counts what changed (decisions 0086, 0106): the moment
// asked, or the end of the member's last visit, the same for every board. No further back than thirty days: what the menu counts is what a member may still
// catch up with.
import { momentOf } from '../../access/computations/looks.ts';
import type { Look } from '../../access/computations/looks.ts';

/** How far back the boards of the menu count what changed, in milliseconds. */
export const COUNTED_BACK = 30 * 86_400_000;

/** Since when the boards are asked what changed: a moment, or the last visit; neither, and nothing is counted. */
export interface Since {
  changedSince?: Date;
  sinceVisit?: boolean;
}

const visitOf = (look: Look | undefined, now: Date): Date | undefined => ((at) => (at ? new Date(at) : undefined))(momentOf(look, now));

/** The moment each of so many boards counts from, the same for all: none where nothing is asked, or no visit ended yet. */
export function momentsOf(boards: number, { changedSince, sinceVisit }: Since, look: Look | undefined, now: Date): (Date | undefined)[] {
  const moment = changedSince ?? (sinceVisit ? visitOf(look, now) : undefined);
  const floored = moment && new Date(Math.max(moment.getTime(), now.getTime() - COUNTED_BACK));
  return Array.from({ length: boards }, () => floored);
}
