// EditBoard — the one who manages a board changes its name, how it is shown, its filter, or whether it is shared.
import type { Board, BoardGiven } from '../../../shared/board.ts';
import { boardKept, mayManageBoard, mayShare } from './computations/boards.ts';
import { boardSeenBy } from './board-seen-by.ts';
import { operation } from '../operation.ts';
import { maySplit } from './computations/split.ts';
import { attributesOf } from '../attributes/state/attributes.ts';
import { accepted } from '../refusal.ts';
import { boardFor, changeBoard } from './state/boards.ts';
import type { Actor } from '../world.ts';

export const editBoard = operation({
  name: 'EditBoard',
  call: async ({ db }, actor: Actor, boardId: number, given: BoardGiven): Promise<Board> => {
    const kept = await boardFor(db, actor, boardId);
    accepted(mayManageBoard(actor, kept));
    accepted(mayShare(actor, given.shared));
    accepted(maySplit(given.split, await attributesOf(db, actor.organization)));
    return boardSeenBy(db, actor, await changeBoard(db, kept.id, boardKept(given)));
  },
});
