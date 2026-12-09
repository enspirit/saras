// A board, shown the way its definition says: as a list (board.ts) or as a kanban
// (board-kanban.ts). The address is the same either way; what the board says decides.

import { readBoard } from '../api/boards.ts';
import { readMailboxes } from '../api/mailboxes.ts';
import { readPrompts } from '../api/prompts.ts';
import { refreshBoards } from '../session.ts';
import { guard } from './actions.ts';
import { showBoardList } from './board.ts';
import type { Open } from './board.ts';
import { showBoardKanban } from './board-kanban.ts';

export const boardPage = guard(async (boardId: number, open: Open) => {
  const [read, prompts, mailboxes] = await Promise.all([readBoard(boardId, open.search), readPrompts(), readMailboxes(), refreshBoards()]);
  if (read.board.mode !== 'kanban') return showBoardList(read, open, prompts, mailboxes);
  // A kanban is not searched: an address kept from when the board was a list may still say a search.
  return showBoardKanban(open.search ? await readBoard(boardId) : read, open, prompts, mailboxes);
});
