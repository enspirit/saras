// ListBoards — observation: the boards a member sees, in the order they gave them, each with how
// many threads it shows them now. The emails are read once, whatever the number of boards. Asked
// since a moment, or since the last visit to each, how many of those threads changed: counted in one
// more read, of the threads that changed since the oldest of the moments and of no other.
import type { Board } from '../../../shared/board.ts';
import type { Sql } from '../../tooling/db.ts';
import { conditionsOfEach } from './computations/boards.ts';
import { changedOfEach, momentsOf, oldestOf } from './computations/changed.ts';
import type { Since } from './computations/changed.ts';
import { operation } from '../operation.ts';
import { boardsSeenBy } from './state/boards.ts';
import type { BoardRow } from './state/boards.ts';
import { looksOf } from '../access/state/members.ts';
import { amongChangedSince } from '../emails/computations/since.ts';
import type { Conditions } from '../emails/computations/conditions.ts';
import { countThreadsMeeting } from '../emails/state/threads.ts';
import type { Actor } from '../world.ts';
import { boardShowing, filterOf } from './board-seen-by.ts';

/** How many threads of each board changed since its moment, in their order: none said of a board that has no moment. */
async function changedIn(db: Sql, actor: Actor, rows: BoardRow[], asked: Since): Promise<(number | undefined)[]> {
  if (!asked.changedSince && !asked.sinceVisit) return [];
  const looks = asked.sinceVisit ? await looksOf(db, actor.member.id, actor.membership.org_id) : {};
  const moments = momentsOf(rows.map((row) => row.id), asked, looks, new Date());
  const [sets, oldest] = [changedOfEach(rows.map(filterOf), moments, 4), oldestOf(moments)];
  if (!oldest) return [];
  const counted = await countThreadsMeeting(db, actor, sets.filter((set): set is Conditions => Boolean(set)), amongChangedSince(oldest, 3));
  let next = 0;
  return sets.map((set) => (set ? counted[next++] : undefined));
}

export const listBoards = operation({
  name: 'ListBoards',
  call: async ({ db }, actor: Actor, asked: Since = {}): Promise<Board[]> => {
    const rows = await boardsSeenBy(db, actor);
    const counts = await countThreadsMeeting(db, actor, conditionsOfEach(rows.map(filterOf), 3));
    const changed = await changedIn(db, actor, rows, asked);
    return rows.map((row, index) => boardShowing(actor, row, counts[index] ?? 0, changed[index]));
  },
});
