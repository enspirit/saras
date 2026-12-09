// A thread open in the reading pane, after the design of the thread. Its header names the thread,
// its people and its step, and carries the buttons that move it. Under it, its emails are the rows
// of one sheet (who, what it starts with, when; under an envelope when it was received, an arrow when
// the mailbox sent it), each unfolding in place into the email. The emails unfolded are those the
// address names, the latest by default. The reply area answers the latest email received, whatever
// is unfolded, unless the Reply button of another email received chose that one: the address says which.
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
import { Button } from '../ui/atoms/button.ts';
import { Chip } from '../ui/atoms/chip.ts';
import { Notice } from '../ui/atoms/notice.ts';
import type { Child } from '../ui/dom.ts';
import { Block } from '../ui/molecules/field.ts';
import { ThreadMessage, ThreadMessages } from '../ui/molecules/thread-message.ts';
import type { ThreadMessageAction, ThreadMessageRow, ThreadMessageUnfolded } from '../ui/molecules/thread-message.ts';
import { Reading, ThreadTitle } from '../ui/organisms/reading.ts';

/** The thread's top: its subject and the buttons that move it, on one line; under it, its attributes, given and changed through the latest email it received. */
function threadTop(subject: string, answering: EmailWithItsReply, done: Done): { header: Child; toolbar: Child } {
  return { header: ThreadTitle({ subject: subject || t('mailbox.noSubject'), actions: decisions(answering, done) }), toolbar: attributesOfEmail(answering, session.attributes) };
}

/** What the address says after its `?` when the reply area answers an email that is not the latest received. */
const ANSWERED = 'reply';

/** A thread as it is shown: the emails unfolded, those read whole, the latest received, the email the reply area answers, and the address of the same thread shown otherwise. */
interface Shown {
  open: Set<number>;
  full: Map<number, EmailWithItsReply>;
  latest: EmailWithItsReply;
  answered: EmailWithItsReply;
  at: (opened: number[], answered: number) => string;
}

/** Whether a Reply button was just clicked: the thread shown next puts the member in the editor, once. */
let replyAsked = false;

/** Reply, on an email received, where a reply is written: the reply area answers that email then, with the member in its editor, and the button of the one it answers is pressed. */
const replyTo = (e: EmailSummary, { open, answered, at }: Shown): ThreadMessageAction | undefined =>
  e.sent || !replyableAt(e.status) ? undefined : { icon: 'reply', label: t('reading.reply'), pressed: e.id === answered.id, onClick: () => ((replyAsked = true), showAt(at([...open], e.id))) };

/** The row of an email: a click on a folded one opens it alone, a click on the open one folds it. */
function rowOf(e: EmailSummary, shown: Shown): ThreadMessageRow {
  const toggled = shown.open.has(e.id) ? [...shown.open].filter((id) => id !== e.id) : [e.id];
  return {
    who: e.fromName || e.fromAddr, snippet: e.snippet, when: fmtDate(e.date),
    sent: e.sent, way: t(e.sent ? 'reading.sent' : 'reading.received'),
    onClick: () => (location.hash = shown.at(toggled, shown.answered.id)),
    action: replyTo(e, shown),
  };
}

/** An email unfolded: from which address, when, to whom, its files, then what it says. A sent reply is an email of its own, so no reply is shown inside another; a draft is, where the reply area does not open on it. */
function unfoldedOf(email: EmailWithItsReply, answered: boolean): ThreadMessageUnfolded {
  const names = (list: { name: string; address: string }[]): string => list.map((a) => a.name || a.address).join(', ');
  const to = names(email.to) || email.mailbox;
  const files = email.attachments.map((a, place) => Chip(a.name || a.type, { icon: 'paperclip', href: email.attachmentsOpen ? `/api/emails/${email.id}/attachments/${place}` : undefined }));
  return {
    address: email.fromName ? email.fromAddr : undefined,
    when: fmtWhen(email.date),
    to: email.cc.length ? t('reading.toCc', { to, cc: names(email.cc) }) : t('reading.to', { to }),
    files: files.length ? files : undefined,
    body: [originalOf(email), draftUnder(email, answered && replyableAt(email.status))],
  };
}

/** Each email as a row of the thread's sheet, unfolded where the address says so. */
const sheetOf = (emails: EmailSummary[], shown: Shown): Child =>
  ThreadMessages(emails.map((e) => {
    const email = shown.open.has(e.id) ? shown.full.get(e.id) : undefined;
    return ThreadMessage(rowOf(e, shown), email && unfoldedOf(email, email.id === shown.answered.id));
  }));

/** Above the reply area when it answers an email that is not the latest received: which one, and the way back to the latest. */
const answeringEarlier = ({ open, latest, answered, at }: Shown): Child =>
  answered.id !== latest.id && Block(Notice('info',
    t('reading.answering', { name: answered.fromName || answered.fromAddr, when: fmtWhen(answered.date) }), ' ',
    Button(t('reading.answerLatest'), { variant: 'link', onClick: () => showAt(at([...open], latest.id)) }),
  ));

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
 * A thread as the address shows it. The emails unfolded are those named, else the latest: an empty list is every email folded, and stays so.
 * The latest email received gives the thread its attributes, and is the one answered unless the address names another email received:
 * a sent reply is not an answer to itself.
 */
async function shownOf(emails: EmailSummary[], opened: number[] | null, hrefOf: HrefOf): Promise<Shown> {
  const last = emails[emails.length - 1]!;
  const open = new Set(opened ?? [last.id]);
  const received = emails.filter((e) => !e.sent);
  const latest = (received[received.length - 1] ?? last).id;
  const named = Number(route().query.get(ANSWERED));
  const answered = received.find((e) => e.id === named)?.id ?? latest;
  const loaded = await Promise.all([...new Set([latest, answered, ...open])].map((id) => readEmail(id)));
  const full = new Map(loaded.map((e) => [e.id, e] as const));
  return { open, full, latest: full.get(latest)!, answered: full.get(answered)!, at: (ids, id) => hrefOf(ids, id === latest ? {} : { [ANSWERED]: String(id) }) };
}

/** The address of a thread shown with these emails unfolded, and `more` said after its `?`. */
export type HrefOf = (opened: number[], more?: Record<string, string>) => string;

/**
 * A thread, read: its top, its emails on one sheet, and the reply area, which answers the latest email received unless a Reply button chose another.
 * `after` is what follows a move or a reply; on the getting-started path, a move is followed: the first email is sorted, then replied to.
 */
export async function threadDetail(threadId: number, opened: number[] | null, prompts: Prompt[], hrefOf: HrefOf, after: After): Promise<Child> {
  const emails = await readThread(threadId);
  const last = emails[emails.length - 1];
  if (!last) return null;
  const shown = await shownOf(emails, opened, hrefOf);
  const then = (what: () => void): Done => (message) => (toast(message), what());
  const moved = then(route().query.has('welcome') ? () => void showThreadNow(threadId, last.id) : after.moved);
  const dock = dockOf(shown.answered, prompts, then(after.replied), { above: answeringEarlier(shown), focused: replyAsked });
  replyAsked = false;
  return Reading({ ...threadTop(emails[0]!.subject, shown.latest, moved), dock }, firstWords(shown.latest.status), sheetOf(emails, shown));
}
