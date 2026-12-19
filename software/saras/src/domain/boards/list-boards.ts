// ListBoards — observation: the boards a member sees, in the order they gave them, each with how
// many threads it shows them now; asked since a moment, or since the member's last visit, how many
// of those threads changed. All of it is counted in one statement over the threads, and no email is
// read (decision 0116): a board that filters on whose turn it is says no number.
import type { Board } from '../../../shared/board.ts';
import type { Sql } from '../../tooling/db.ts';
import { menuCountsOf } from './computations/counted.ts';
import { momentsOf } from './computations/changed.ts';
import type { Since } from './computations/changed.ts';
import { operation } from '../operation.ts';
import { boardsSeenBy } from './state/boards.ts';
import type { BoardRow } from './state/boards.ts';
import { lookOf } from '../access/state/members.ts';
import { countThreads } from '../emails/state/threads.ts';
import type { Actor } from '../world.ts';
import { boardShowing, filterOf } from './board-seen-by.ts';

/** The moment each board counts what changed from: none when nothing is asked, or no visit ended yet. */
async function momentsFor(db: Sql, actor: Actor, rows: BoardRow[], asked: Since): Promise<(Date | undefined)[]> {
  if (!asked.changedSince && !asked.sinceVisit) return [];
  const look = asked.sinceVisit ? await lookOf(db, actor.member.id, actor.membership.org_id) : undefined;
  return momentsOf(rows.length, asked, look, new Date());
}

export const listBoards = operation({
  name: 'ListBoards',
  call: async ({ db }, actor: Actor, asked: Since = {}): Promise<Board[]> => {
    const rows = await boardsSeenBy(db, actor);
    const { asked: counts, each } = menuCountsOf(rows.map(filterOf), await momentsFor(db, actor, rows, asked), 3);
    const counted = await countThreads(db, actor, counts);
    const at = (index?: number): number | undefined => (index === undefined ? undefined : counted[index]);
    return rows.map((row, index) => boardShowing(actor, row, at(each[index]!.count), at(each[index]!.changed)));
  },
});
