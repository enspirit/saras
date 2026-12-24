// CreateBoard — a member makes a board: a named view of threads, shown as a list or as a kanban,
// defined by a filter as the menu of the filters says it: where they stand, their values, their mailbox, whose turn it is, whether they are read (decisions 0115, 0155).
import type { Board, BoardGiven } from '../../../shared/board.ts';
import { boardKept, mayShare } from './computations/boards.ts';
import { boardSeenBy } from './board-seen-by.ts';
import { operation } from '../operation.ts';
import { maySplit } from './computations/split.ts';
import { attributesOf } from '../attributes/state/attributes.ts';
import { accepted } from '../refusal.ts';
import { addBoard } from './state/boards.ts';
import type { Actor } from '../world.ts';

export const createBoard = operation({
  name: 'CreateBoard',
  call: async ({ db }, actor: Actor, given: BoardGiven): Promise<Board> => {
    accepted(mayShare(actor, given.shared));
    accepted(maySplit(given.split, await attributesOf(db, actor.organization)));
    return boardSeenBy(db, actor, await addBoard(db, actor, boardKept(given)));
  },
});
