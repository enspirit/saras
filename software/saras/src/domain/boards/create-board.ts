// CreateBoard — a member makes a board: a named view of emails, defined by a filter on their
// attributes and on the facts of an email (mailbox, how recent, sender, keywords, attachments).
//
//   DomPre   (none)
//   DomPost  the member has one more board, with this name and this filter
//   ReqPre   it has a name (the type of its input says so)
//            only an administrator makes it shared
//   ReqPost  the filter is kept reduced to the attributes we know
//            a board shows each member only the emails of mailboxes they may use
import type { Board, BoardGiven } from '../../../shared/board.ts';
import { boardKept, mayShare } from '../computations/boards.ts';
import { boardSeenBy } from '../observations/boards.ts';
import { operation } from '../operation.ts';
import { accepted } from '../refusal.ts';
import { addBoard } from '../state/boards.ts';
import type { Actor } from '../world.ts';

export const createBoard = operation({
  name: 'CreateBoard',
  call: async ({ db }, actor: Actor, given: BoardGiven): Promise<Board> => {
    accepted(mayShare(actor, given.shared));
    return boardSeenBy(db, actor, await addBoard(db, actor, boardKept(given)));
  },
});
