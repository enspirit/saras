// ListBoards — observation: the boards a member sees, in the order they gave them, each with how
// many emails it shows them now.
import type { Board } from '../../../shared/board.ts';
import { operation } from '../operation.ts';
import { boardsSeenBy } from '../state/boards.ts';
import type { Actor } from '../world.ts';
import { boardSeenBy } from './board-seen-by.ts';

export const listBoards = operation({
  name: 'ListBoards',
  call: async ({ db }, actor: Actor): Promise<Board[]> => {
    const boards: Board[] = [];
    for (const row of await boardsSeenBy(db, actor)) boards.push(await boardSeenBy(db, actor, row));
    return boards;
  },
});
