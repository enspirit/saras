// The page of a board: every screen that lists threads. One a member kept and one the workflow gives for a step are
// read and shown the same way; what the definition of the board says decides how: as a list (board-list.ts) or as a
// kanban (board-kanban.ts). The address is the same either way.

import type { BoardOrigin } from '../../shared/board-definition.ts';
import { readMailboxes } from '../api/mailboxes.ts';
import { readPrompts } from '../api/prompts.ts';
import { route } from '../navigation.ts';
import { refreshAttributes, refreshBoards } from '../session.ts';
import { guard } from './actions.ts';
import type { Open } from './board-addresses.ts';
import { showBoardKanban } from './board-kanban.ts';
import { showBoardList } from './board-list.ts';
import { readBoardOnScreen } from './board-threads.ts';
import { filterAt } from './process-filter.ts';

/**
 * Shows the board a definition comes from, as its address opens it. The boards of the menu are read again with one a member kept: its name, its count.
 * The prompts, the mailboxes and the attributes are what the browser keeps of them (../kept.ts): asked of the server only once the member changed them.
 */
export const boardPage = guard(async (origin: BoardOrigin, open: Open) => {
  const [read, prompts, mailboxes] = await Promise.all([readBoardOnScreen(origin, open.search, filterAt(route().query)), readPrompts(), readMailboxes(), refreshAttributes(), 'board' in origin && refreshBoards()]);
  if (read.board.definition.mode !== 'kanban') return showBoardList(read, open, prompts, mailboxes);
  // A kanban is not searched: an address kept from when the board was a list may still say a search.
  return showBoardKanban(open.search ? await readBoardOnScreen(origin) : read, open, prompts, mailboxes);
});
