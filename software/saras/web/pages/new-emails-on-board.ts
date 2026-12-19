// The new emails a member is writing, on the boards (decision 0072): each has a card among the conversations of a board that would
// show the thread it begins, as that thread will be once the email left. Its card says whom it goes to and where it is: a draft,
// leaving, or not sent, with why. They are the member's alone: a colleague sees none of them. Opening one shows it where a thread is read.

import type { Attribute } from '../../shared/attribute.ts';
import type { NewEmailWaiting } from '../../shared/new-email.ts';
import { readNewEmails } from '../api/composing.ts';
import { t } from '../i18n.ts';
import { fmtDate, fmtFull } from '../i18n/dates.ts';
import { chipFor } from './attribute-values.ts';
import { numberOfNew } from './board-addresses.ts';
import { attributesShownBy, newEmailHref } from './boards-on-screen.ts';
import type { BoardOnScreen } from './boards-on-screen.ts';
import { standsOn } from './new-email-context.ts';
import { RichText } from '../ui/atoms/text.ts';
import { ThreadCard } from '../ui/molecules/thread-card.ts';
import type { ThreadCardEntry } from '../ui/molecules/thread-card.ts';

/** The words of what is written, its paragraphs and its lines apart: the head of an email forwarded is a line each. */
function wordsOf(html: string): string {
  const text = RichText(html);
  for (const line of text.querySelectorAll('br')) line.replaceWith(' ');
  return [...text.childNodes].map((node) => node.textContent).join(' ');
}

/** Where a new email is, as its card says it: not sent, with why in the place of what it says; leaving; or a draft. */
function standing(n: NewEmailWaiting): Pick<ThreadCardEntry, 'state' | 'snippet'> {
  const written = wordsOf(n.html);
  if (n.notSent) return { state: { is: 'theirs', label: t('newEmail.card.notSent') }, snippet: t(`server.${n.notSent}`) };
  return { state: { is: 'draft', label: t(n.mode === 'leaving' ? 'mailbox.thread.sending' : 'mailbox.thread.drafting') }, snippet: written };
}

/** What the card of a new email says: whom it goes to, as the card of the thread it begins will, its subject, where it is, its values, and the files that wait with it. */
export const entryOfNewEmail = (n: NewEmailWaiting, attributes: Attribute[]): ThreadCardEntry => ({
  with: n.to[0] ?? '',
  party: n.to.length ? t('mailbox.thread.to', { who: n.to[0]!, others: n.to.length - 1 }) : t('newEmail.card.toNobody'),
  title: n.subject || t('mailbox.noSubject'),
  ...standing(n),
  tags: [attributes.filter((a) => !a.system).map((a) => chipFor(a, n.attributes[a.key]?.value, true))],
  dates: { last: fmtDate(n.savedAt), title: t('newEmail.card.kept', { when: fmtFull(n.savedAt) }) },
  count: n.files.length ? t('files.sentWith', { count: n.files.length }) : t('newEmail.title'),
});

/** A new email on a board: the step its thread begins in, and its card. */
export interface NewEmailCard {
  step: string;
  card: HTMLElement;
}

/**
 * The cards of the new emails the member writes that a board shows, the one open (`composing`, as its address says) marked: `raised`
 * on a kanban. None while the board is searched; and none when they cannot be read, the board being shown all the same.
 */
export async function newEmailsOn(board: BoardOnScreen, composing: string | null, raised = false): Promise<NewEmailCard[]> {
  const mine = await readNewEmails().catch(() => []);
  const [open, shown] = [numberOfNew(composing), attributesShownBy(board)];
  const cardOf = (n: NewEmailWaiting): HTMLElement =>
    ThreadCard({ ...entryOfNewEmail(n, shown), raised, current: n.id === open, onClick: () => void (location.hash = newEmailHref(board, n.id)) });
  return mine.filter((n) => standsOn(board.definition.filter, n)).map((n) => ({ step: n.step, card: cardOf(n) }));
}
