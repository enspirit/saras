// CreateBoard — a member makes a board: a named view of threads, shown as a list or as a kanban,
// defined by a filter on their attributes and on the facts of an email (mailbox, how recent, sender, keywords, attachments).
import type { Board, BoardGiven } from '../../../shared/board.ts';
import { boardKept, mayShare } from './computations/boards.ts';
import { boardSeenBy } from './board-seen-by.ts';
import { operation } from '../operation.ts';
import { accepted } from '../refusal.ts';
import { addBoard } from './state/boards.ts';
import type { Actor } from '../world.ts';

export const createBoard = operation({
  name: 'CreateBoard',
  call: async ({ db }, actor: Actor, given: BoardGiven): Promise<Board> => {
    accepted(mayShare(actor, given.shared));
    return boardSeenBy(db, actor, await addBoard(db, actor, boardKept(given)));
  },
});
