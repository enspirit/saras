
// A board: the threads holding an email its filter keeps, shown as a box shows its own, with the
// way to change it, and the switch to see the same threads as a kanban (board-kanban.ts).

import { readBoard } from '../api/boards.ts';
import { readMailboxes } from '../api/mailboxes.ts';
import { readPrompts } from '../api/prompts.ts';
import { t } from '../i18n.ts';
import { guard } from './actions.ts';
import { fetchButton } from './email-list-parts.ts';
import { queryOf, showEmails } from './emails.ts';
import { threadDetail } from './thread-reading.ts';
import { showPage } from '../navigation.ts';
import { refreshBoards } from '../session.ts';
import { Button } from '../ui/atoms/button.ts';
import type { Child } from '../ui/dom.ts';

/** The address of a board. */
export const boardHref = (boardId: number): string => `#/boards/${boardId}`;
/** The address of a board as searched; of one of its threads open beside the list; and of the emails of that thread unfolded. */
export const listHref = (boardId: number, search: string, threadId?: number, opened: number[] | null = null): string =>
  `${boardHref(boardId)}${queryOf(search, opened, threadId ? { thread: String(threadId) } : {})}`;
/** The address of a board seen as a kanban; of one of its threads open over it; and of the emails of that thread unfolded. */
export const kanbanHref = (boardId: number, threadId?: number, opened: number[] | null = null): string =>
  `${boardHref(boardId)}${queryOf('', opened, { view: 'kanban', ...(threadId ? { thread: String(threadId) } : {}) })}`;

const editButton = (boardId: number): HTMLButtonElement =>
  Button(t('boards.edit'), { variant: 'ghost', icon: 'pencil', iconOnly: true, title: t('boards.edit'), onClick: () => (location.hash = `#/boards/edit/${boardId}`) });

/** The switch between the two ways of seeing a board: from the list to the kanban, and back. */
const switchButton = (boardId: number, to: 'list' | 'kanban'): HTMLButtonElement =>
  to === 'kanban'
    ? Button(t('boards.showKanban'), { variant: 'ghost', icon: 'kanban', iconOnly: true, onClick: () => (location.hash = kanbanHref(boardId)) })
    : Button(t('boards.showList'), { variant: 'ghost', icon: 'list', iconOnly: true, onClick: () => (location.hash = boardHref(boardId)) });

/** The controls of a board after fetching, the same in both ways of seeing it: its rules, then the switch to the other. */
const controls = (board: { id: number; canManage: boolean }, to: 'list' | 'kanban'): Child => [board.canManage && editButton(board.id), switchButton(board.id, to)];

/** The head of a board as a kanban: fetching, next to when mail was last fetched, then its rules and the switch to the list. */
export const kanbanControls = (board: { id: number; canManage: boolean }, mailboxes: Parameters<typeof fetchButton>[0]): Child => [fetchButton(mailboxes), controls(board, 'list')];

/** A board as a list: each line is a thread, read beside it as a box reads its own. A decision leaves the reader on the board, with the thread. */
export const boardPage = guard(async (boardId: number, threadId: number | null, search: string, opened: number[] | null) => {
  const [{ board, threads }, prompts, mailboxes] = await Promise.all([readBoard(boardId, search), readPrompts(), readMailboxes(), refreshBoards()]);
  await showEmails({
    title: board.name,
    icon: 'list',
    view: { board: board.id, search },
    emails: threads,
    total: board.count,
    listHref: (text) => listHref(board.id, text),
    hrefOf: (id, text) => listHref(board.id, text, id),
    load: async (text) => (await readBoard(board.id, text)).threads,
    emptyText: t('boards.empty'),
    actions: controls(board, 'kanban'),
    selectedId: threadId,
    detail: threadId ? (prompts) => threadDetail(threadId, opened, prompts, (ids) => listHref(board.id, search, threadId, ids), showPage) : undefined,
  }, prompts, mailboxes);
});
