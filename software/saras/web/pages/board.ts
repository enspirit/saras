// A board shown as a list: the threads holding an email its filter keeps, shown as a box shows its
// own, with the way to change the board. Its addresses and its controls are the same shown as a
// kanban (board-kanban.ts): which of the two is the board's to say (board-page.ts).

import type { ThreadsOfBoard } from '../../shared/board.ts';
import type { Mailbox } from '../../shared/mailbox.ts';
import type { Prompt } from '../../shared/prompt.ts';
import { readBoard } from '../api/boards.ts';
import { t } from '../i18n.ts';
import { iconOfBoard } from './boxes.ts';
import { queryOf, showEmails } from './emails.ts';
import { threadDetail } from './thread-reading.ts';
import { Button } from '../ui/atoms/button.ts';
import type { Child } from '../ui/dom.ts';

/** The address of a board. */
export const boardHref = (boardId: number): string => `#/boards/${boardId}`;
/** The address of a board as searched; of one of its threads open; and of the emails of that thread unfolded. */
export const threadHref = (boardId: number, search: string, threadId?: number, opened: number[] | null = null, more: Record<string, string> = {}): string =>
  `${boardHref(boardId)}${queryOf(search, opened, threadId ? { thread: String(threadId), ...more } : more)}`;

/** The control of a board after fetching, however it is shown: the way to its definition, for who manages it. */
export const boardControls = (board: { id: number; canManage: boolean }): Child =>
  board.canManage && Button(t('boards.edit'), { variant: 'ghost', icon: 'pencil', iconOnly: true, title: t('boards.edit'), onClick: () => (location.hash = `#/boards/edit/${board.id}`) });

/** A thread of the board open in the address: where it is, as searched, and which of its emails are unfolded. */
export interface Open {
  threadId: number | null;
  search: string;
  opened: number[] | null;
}

/** A board as a list: each line is a thread, read beside it as a box reads its own, and a thread moved gives way to the next one of the list. */
export async function showBoardList({ board, threads }: ThreadsOfBoard, { threadId, search, opened }: Open, prompts: Prompt[], mailboxes: Mailbox[]): Promise<void> {
  await showEmails({
    title: board.name,
    icon: iconOfBoard(board),
    view: { board: board.id, search },
    emails: threads,
    total: board.count,
    listHref: (text) => threadHref(board.id, text),
    hrefOf: (id, text) => threadHref(board.id, text, id),
    load: async (text) => (await readBoard(board.id, text)).threads,
    emptyText: t('boards.empty'),
    actions: boardControls(board),
    selectedId: threadId,
    detail: threadId ? (prompts, after) => threadDetail(threadId, opened, prompts, (ids, more) => threadHref(board.id, search, threadId, ids, more), after) : undefined,
  }, prompts, mailboxes);
}
