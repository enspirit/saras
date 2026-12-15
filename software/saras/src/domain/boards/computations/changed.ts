// Pure: since when each board of the menu counts what changed (decision 0086): the moment asked, the
// same for every board; or, since the last visit, that of each, which a board never looked at takes
// from the process. No further back than thirty days: what the menu counts is what a member may still
// catch up with, and what is read to count it is what came in since, however much the mailboxes hold.
import type { BoardFilter } from '../../../../shared/board.ts';
import { momentOf } from '../../access/computations/looks.ts';
import type { Looks } from '../../access/computations/looks.ts';
import type { Conditions } from '../../emails/computations/conditions.ts';
import { andChangedSince } from '../../emails/computations/since.ts';
import { conditionsOf } from './boards.ts';

/** How far back the boards of the menu count what changed, in milliseconds. */
export const COUNTED_BACK = 30 * 86_400_000;

/** Since when the boards are asked what changed: a moment, or the last visit to each; neither, and nothing is counted. */
export interface Since {
  changedSince?: Date;
  sinceVisit?: boolean;
}

const visitOf = (looks: Looks, board: number, now: Date): Date | undefined => ((at) => (at ? new Date(at) : undefined))(momentOf(looks, String(board), now));

/** The moment each board counts from, in their order: none where nothing is asked, or no visit ended yet. */
export function momentsOf(boards: number[], { changedSince, sinceVisit }: Since, looks: Looks, now: Date): (Date | undefined)[] {
  const floor = now.getTime() - COUNTED_BACK;
  const moments = boards.map((board) => changedSince ?? (sinceVisit ? visitOf(looks, board, now) : undefined));
  return moments.map((moment) => moment && new Date(Math.max(moment.getTime(), floor)));
}

/** The oldest of the moments: nothing that came in before it is counted by any board. */
export const oldestOf = (moments: (Date | undefined)[]): Date | undefined =>
  moments.reduce<Date | undefined>((oldest, moment) => (moment && (!oldest || moment < oldest) ? moment : oldest), undefined);

/**
 * The conditions of the threads each filter keeps that changed since its moment, for the filters that have one, to be met in one
 * statement: the parameters of each are numbered after those of the one before, from `first`.
 */
export function changedOfEach(filters: BoardFilter[], moments: (Date | undefined)[], first: number): (Conditions | undefined)[] {
  let next = first;
  return filters.map((filter, index) => {
    const since = moments[index];
    if (!since) return undefined;
    const conditions = andChangedSince(conditionsOf(filter, next), since, next);
    next += conditions.params.length;
    return conditions;
  });
}
