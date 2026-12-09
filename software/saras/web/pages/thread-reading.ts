// A thread open in the reading pane, after the design of the thread. Its header names the thread,
// its people and its step, and carries the buttons that move it. Under it, each email is a box of
// its own: a row (when, who, what it starts with; marked when the mailbox sent it) that unfolds in the same
// box into the email. The emails unfolded are those the address names, the latest by default, and
// several may be open at once. The reply area answers the latest email, whatever is unfolded.
// A box, a board and a kanban show a thread with this, each saying what follows a move and what
// follows a reply.

import type { EmailSummary, EmailWithItsReply } from '../../shared/email.ts';
import type { Prompt } from '../../shared/prompt.ts';
import { readEmail } from '../api/emails.ts';
import { readThread } from '../api/threads.ts';
import { route, showPage } from '../navigation.ts';
import { toast } from './actions.ts';
import { attributesOfEmail } from './email-attributes.ts';
import { replyableAt } from './marks.ts';
import { decisions, dockOf, draftUnder, originalOf } from './reading.ts';
import type { Done } from './reading.ts';
import { BOXES_ON_SCREEN } from './boxes.ts';
import { t } from '../i18n.ts';
import { fmtDate, fmtWhen } from '../i18n/dates.ts';
import { session } from '../session.ts';
import { Chip } from '../ui/atoms/chip.ts';
import { Notice } from '../ui/atoms/notice.ts';
import type { Child } from '../ui/dom.ts';
import { Block } from '../ui/molecules/field.ts';
import { ThreadMessage } from '../ui/molecules/thread-message.ts';
import type { ThreadMessageHead } from '../ui/molecules/thread-message.ts';
import { Reading, ThreadTitle } from '../ui/organisms/reading.ts';

/** The thread's top: its subject and the buttons that move it, on one line; under it, its attributes, given and changed through the latest email it received. */
function threadTop(subject: string, answering: EmailWithItsReply, done: Done): { header: Child; toolbar: Child } {
  return { header: ThreadTitle({ subject: subject || t('mailbox.noSubject'), actions: decisions(answering, done) }), toolbar: attributesOfEmail(answering, session.attributes) };
}

/** The head of an unfolded email: who wrote it, from which address, when, and to whom. */
function headOf(email: EmailWithItsReply): ThreadMessageHead {
  const names = (list: { name: string; address: string }[]): string => list.map((a) => a.name || a.address).join(', ');
  const to = names(email.to) || email.mailbox;
  return {
    who: email.fromName || email.fromAddr,
    address: email.fromName ? email.fromAddr : undefined,
    when: fmtWhen(email.date),
    to: email.cc.length ? t('reading.toCc', { to, cc: names(email.cc) }) : t('reading.to', { to }),
  };
}

/** The body of an unfolded email: its files, then what it says. A sent reply is an email of its own, so no reply is shown inside another; a draft is, where the reply area does not open on it. */
function bodyOfMessage(email: EmailWithItsReply, answered: boolean): Child {
  return [
    email.attachments.map((a, place) => Chip(a.name || a.type, { icon: 'paperclip', href: email.attachmentsOpen ? `/api/emails/${email.id}/attachments/${place}` : undefined })),
    originalOf(email),
    draftUnder(email, answered && replyableAt(email.status)),
  ];
}

/** Each email as its box: unfolded, its body in the box; a click on a folded one opens it alone, a click on the open one folds it. */
function boxesOf(emails: EmailSummary[], open: Set<number>, full: Map<number, EmailWithItsReply>, answeringId: number, hrefOf: (opened: number[]) => string): Child {
  // One email open at a time: opening one folds the others; clicking the open one folds it.
  const toggled = (id: number): number[] => (open.has(id) ? [...open].filter((n) => n !== id) : [id]);
  return emails.map((e) => {
    const email = full.get(e.id);
    const unfolded = open.has(e.id) && email !== undefined;
    return ThreadMessage({
      when: fmtDate(e.date),
      who: e.fromName || e.fromAddr,
      snippet: e.snippet,
      sent: e.sent,
      unfolded,
      onClick: () => (location.hash = hrefOf(toggled(e.id))),
    }, unfolded ? headOf(email) : undefined, unfolded ? bodyOfMessage(email, email.id === answeringId) : undefined);
  });
}

/** The address of the thread in the box of the step it stands in now, on the getting-started path: there a move takes it to another box, and the reader stays with it, to reply to it. */
const threadNow = async (threadId: number, emailId: number): Promise<string> => {
  const { status } = await readEmail(emailId);
  const box = BOXES_ON_SCREEN.find((b) => b.id === status) ?? BOXES_ON_SCREEN[0]!;
  return `#/${box.path}/${threadId}?welcome`;
};

/** Goes to an address, or shows the page again when it is the one already shown, which an address that does not change would not do. */
export const showAt = (href: string): void => {
  if (location.hash === href) showPage();
  else location.hash = href;
};

/** Follows the thread to the box of its step, on the getting-started path. */
const showThreadNow = async (threadId: number, emailId: number): Promise<void> => showAt(await threadNow(threadId, emailId));

/** What follows what a member does to a thread, which the list it is read from says: once they moved it with a button of its top, and once they replied or kept a draft. */
export interface After {
  moved: () => void;
  replied: () => void;
}

/** What a thread to sort says on the getting-started path, where no reply area says what to do first. */
const firstWords = (status: string): Child => route().query.has('welcome') && !replyableAt(status) && Block(Notice('info', t('welcome.sortIt')));

/**
 * The emails unfolded are those named, else the latest. The reply area answers the latest email received, whatever is unfolded.
 * `after` is what follows a move or a reply; on the getting-started path, a move is followed: the first email is sorted, then replied to.
 */
export async function threadDetail(threadId: number, opened: number[] | null, prompts: Prompt[], hrefOf: (opened: number[]) => string, after: After): Promise<Child> {
  const emails = await readThread(threadId);
  const latestSummary = emails[emails.length - 1];
  if (!latestSummary) return null;
  // No list in the address: the latest is open. An empty list is every email folded, and stays so.
  const open = new Set(opened ?? [latestSummary.id]);
  // The reply area answers the newest email received, whose attributes the thread shows: a sent reply is not an answer to itself.
  const answeringSummary = [...emails].reverse().find((e) => !e.sent) ?? latestSummary;
  const loaded = await Promise.all([...new Set([answeringSummary.id, ...open])].map((id) => readEmail(id)));
  const full = new Map(loaded.map((e) => [e.id, e] as const));
  const answering = full.get(answeringSummary.id)!;
  const then = (what: () => void): Done => (message) => (toast(message), what());
  const moved = then(route().query.has('welcome') ? () => void showThreadNow(threadId, latestSummary.id) : after.moved);
  return Reading({ ...threadTop(emails[0]!.subject, answering, moved), dock: dockOf(answering, prompts, then(after.replied)) }, firstWords(answering.status), boxesOf(emails, open, full, answering.id, hrefOf));
}
