
// A board: the emails its filter keeps, shown as a box is, with the way to change it, and the
// switch to see the same emails as a kanban (board-kanban.ts).

import { readBoard } from '../api/boards.ts';
import { readMailboxes } from '../api/mailboxes.ts';
import { readPrompts } from '../api/prompts.ts';
import { t } from '../i18n.ts';
import { guard } from './actions.ts';
import { fetchButton } from './email-list-parts.ts';
import { showEmails } from './emails.ts';
import { refreshBoards } from '../session.ts';
import { Button } from '../ui/atoms/button.ts';
import type { Child } from '../ui/dom.ts';

/** The address of a board, and of one of its emails open beside the list. */
export const boardHref = (boardId: number): string => `#/boards/${boardId}`;
/** The address of a board as searched, and of one of its emails open beside the list. */
export const listHref = (boardId: number, search: string, emailId?: number): string => {
  const query = new URLSearchParams({ ...(emailId ? { email: String(emailId) } : {}), ...(search ? { search } : {}) }).toString();
  return `${boardHref(boardId)}${query ? `?${query}` : ''}`;
};
/** The address of a board seen as a kanban. */
export const kanbanHref = (boardId: number, emailId?: number): string => `${boardHref(boardId)}?view=kanban${emailId ? `&email=${emailId}` : ''}`;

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

export const boardPage = guard(async (boardId: number, selectedId: number | null, search: string) => {
  const [{ board, emails }, prompts, mailboxes] = await Promise.all([readBoard(boardId, search), readPrompts(), readMailboxes(), refreshBoards()]);
  await showEmails({
    title: board.name,
    icon: 'list',
    view: { board: board.id, search },
    emails,
    total: board.count,
    listHref: (text) => listHref(board.id, text),
    hrefOf: (id, text) => listHref(board.id, text, id),
    load: async (text) => (await readBoard(board.id, text)).emails,
    emptyText: t('boards.empty'),
    actions: controls(board, 'kanban'),
    selectedId,
  }, prompts, mailboxes);
});
