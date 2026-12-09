// ListBoards — observation: the boards a member sees, in the order they gave them, each with how
// many threads it shows them now. The emails are read once, whatever the number of boards.
import type { Board } from '../../../shared/board.ts';
import { conditionsOfEach } from './computations/boards.ts';
import { operation } from '../operation.ts';
import { boardsSeenBy } from './state/boards.ts';
import { countThreadsMeeting } from '../emails/state/threads.ts';
import type { Actor } from '../world.ts';
import { boardShowing, filterOf } from './board-seen-by.ts';

export const listBoards = operation({
  name: 'ListBoards',
  call: async ({ db }, actor: Actor): Promise<Board[]> => {
    const rows = await boardsSeenBy(db, actor);
    const counts = await countThreadsMeeting(db, actor, conditionsOfEach(rows.map(filterOf), 3));
    return rows.map((row, index) => boardShowing(actor, row, counts[index] ?? 0));
  },
});
