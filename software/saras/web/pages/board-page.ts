// The page of a board: every screen that lists threads. One a member kept and one the workflow gives for a step are
// read and shown the same way; what the definition of the board says decides how: as a list (board-list.ts) or as a
// kanban (board-kanban.ts). The address is the same either way.

import type { BoardOrigin } from '../../shared/board-definition.ts';
import { readMailboxes } from '../api/mailboxes.ts';
import { readPrompts } from '../api/prompts.ts';
import { route } from '../navigation.ts';
import { boardsAreOld, refreshAttributes, refreshBoards } from '../session.ts';
import { guard } from './actions.ts';
import type { Open } from './board-addresses.ts';
import { showBoardKanban } from './board-kanban.ts';
import { showBoardList } from './board-list.ts';
import { boardOnScreen, boardShown, readBoardOnScreen } from './board-threads.ts';
import { filterAt } from './process-filter.ts';
import { threadComing } from './thread-shown.ts';
import { lookingIn } from './since.ts';

/**
 * Shows the board a definition comes from, as its address opens it. The boards of the menu are read again with one a member kept: its name, its count; with another board, once a minute, for what changed in each.
 * With a thread open, it is the board already on screen when it is the same one: opening a thread, unfolding an email or opening the reply area does not
 * ask the server again for what the member is looking at (board-threads.ts). The thread the address names is asked for at once, not after the board.
 * The prompts, the mailboxes and the attributes are what the browser keeps of them (../kept.ts): asked of the server only once the member changed them.
 */
export const boardPage = guard(async (origin: BoardOrigin, open: Open) => {
  const { query } = route();
  await lookingIn(origin);
  if (open.threadId) threadComing(open.threadId, undefined, open.opened, query);
  const handed = boardOnScreen(origin, open.search, filterAt(query), open.threadId);
  const [read, prompts, mailboxes] = await Promise.all([handed ?? readBoardOnScreen(origin, open.search, filterAt(query)), readPrompts(), readMailboxes(), refreshAttributes(), !handed && ('board' in origin || boardsAreOld()) && refreshBoards()]);
  boardShown(read, open.search);
  if (read.board.definition.mode !== 'kanban') return showBoardList(read, open, prompts, mailboxes);
  // A kanban is not searched: an address kept from when the board was a list may still say a search.
  return showBoardKanban(open.search ? await readBoardOnScreen(origin) : read, open, prompts, mailboxes);
});
