// A board: the emails its filter keeps, shown as a box is, with the way to change it. One across
// organisations shows the emails of each: an email is handled from its own, where the browser goes to work when it is opened.

import type { EmailSummary } from '../../shared/email.ts';
import { chooseOrganization } from '../api/access.ts';
import { readBoard } from '../api/boards.ts';
import { readMailboxes } from '../api/mailboxes.ts';
import { readPrompts } from '../api/prompts.ts';
import { t } from '../i18n.ts';
import { start } from '../navigation.ts';
import { guard, toast } from './actions.ts';
import { showEmails } from './emails.ts';
import { me, refreshBoards } from '../session.ts';
import { Button } from '../ui/atoms/button.ts';

/** The address of a board, and of one of its emails open beside the list. */
export const boardHref = (boardId: number): string => `#/boards/${boardId}`;
/** The address of a board as searched, and of one of its emails open beside the list. */
const listHref = (boardId: number, search: string, emailId?: number): string => {
  const query = new URLSearchParams({ ...(emailId ? { email: String(emailId) } : {}), ...(search ? { search } : {}) }).toString();
  return `${boardHref(boardId)}${query ? `?${query}` : ''}`;
};

const editButton = (boardId: number): HTMLButtonElement =>
  Button(t('boards.edit'), { variant: 'ghost', icon: 'pencil', iconOnly: true, title: t('boards.edit'), onClick: () => (location.hash = `#/boards/edit/${boardId}`) });

/** ChooseOrganization, for the email being opened when it is of another organisation: its prompts, its attributes and its key are there. The application starts over at the same address, which the board still answers. */
async function wentWhereItIs(emails: EmailSummary[], selectedId: number | null): Promise<boolean> {
  const there = emails.find((e) => e.id === selectedId)?.organization;
  const organisation = me().organizations.find((o) => o.id === there);
  if (!organisation || organisation.id === me().organization.id) return false;
  await chooseOrganization(organisation.id);
  toast(t('organization.nowIn', { organization: organisation.name }));
  await start();
  return true;
}

export const boardPage = guard(async (boardId: number, selectedId: number | null, search: string) => {
  const [{ board, emails }, prompts, mailboxes] = await Promise.all([readBoard(boardId, search), readPrompts(), readMailboxes(), refreshBoards()]);
  if (board.across && (await wentWhereItIs(emails, selectedId))) return;
  await showEmails({
    across: board.across,
    title: board.name,
    icon: 'list',
    view: { board: board.id, search },
    emails,
    total: board.count,
    listHref: (text) => listHref(board.id, text),
    hrefOf: (id, text) => listHref(board.id, text, id),
    load: async (text) => (await readBoard(board.id, text)).emails,
    emptyText: t('boards.empty'),
    actions: board.canManage && editButton(board.id),
    selectedId,
  }, prompts, mailboxes);
});
