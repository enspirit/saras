// A thread open in the reading pane, after the design of the thread. Its header names the thread,
// its people and its step, and carries the buttons that move it. Under it, each email is a box of
// its own: a row (when, who, what it starts with, where it was sent from) that unfolds in the same
// box into the email. The emails unfolded are those the address names, the latest by default, and
// several may be open at once. The reply area answers the latest email, whatever is unfolded.

import type { EmailSummary, EmailWithItsReply } from '../../shared/email.ts';
import type { Prompt } from '../../shared/prompt.ts';
import { readEmail } from '../api/emails.ts';
import { readThread } from '../api/threads.ts';
import { toast } from './actions.ts';
import { attributesOfEmail } from './email-attributes.ts';
import { decisions, dockOf, originalOf } from './reading.ts';
import type { Done } from './reading.ts';
import { BOXES } from '../../shared/email.ts';
import { BOXES_ON_SCREEN } from './boxes.ts';
import { t } from '../i18n.ts';
import { fmtDate, fmtWhen } from '../i18n/dates.ts';
import { session } from '../session.ts';
import { Chip } from '../ui/atoms/chip.ts';
import type { Child } from '../ui/dom.ts';
import { ThreadMessage } from '../ui/molecules/thread-message.ts';
import type { ThreadMessageHead, ThreadMessageRow } from '../ui/molecules/thread-message.ts';
import { Reading, ThreadTitle } from '../ui/organisms/reading.ts';

/** Written by a member: from the mailbox's own address. A received email is never one, whatever was replied to it. */
const sentByMember = (e: EmailSummary): boolean => e.fromAddr.toLowerCase() === e.mailbox.toLowerCase();

/** Where a member's email was sent from, as a tag: saras, when the reply was sent by it, or the mailbox itself. */
const originOf = (e: EmailSummary): ThreadMessageRow['origin'] => {
  if (!sentByMember(e)) return undefined;
  return e.replyMode === 'sent' ? { label: t('mailbox.thread.sentFromSaras'), tone: 'ok' } : { label: t('mailbox.thread.sentFromMailbox'), tone: 'neutral' };
};

/** The thread's top: its subject and the decisions that move it, on one line; under it, the attributes of its latest email. */
function threadTop(subject: string, latest: EmailWithItsReply, done: Done): { header: Child; toolbar: Child } {
  return { header: ThreadTitle({ subject: subject || t('mailbox.noSubject'), actions: decisions(latest, done) }), toolbar: attributesOfEmail(latest, session.attributes) };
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

/** The body of an unfolded email: its files, then what it says. A sent reply is an email of its own, so no reply is shown inside another. */
function bodyOfMessage(email: EmailWithItsReply): Child {
  return [
    email.attachments.map((a, place) => Chip(a.name || a.type, { icon: 'paperclip', href: email.attachmentsOpen ? `/api/emails/${email.id}/attachments/${place}` : undefined })),
    originalOf(email),
  ];
}

/** Each email as its box: unfolded, its body in the box; a click on a folded one opens it alone, a click on the open one folds it. */
function boxesOf(emails: EmailSummary[], open: Set<number>, full: Map<number, EmailWithItsReply>, hrefOf: (opened: number[]) => string): Child {
  // One email open at a time: opening one folds the others; clicking the open one folds it.
  const toggled = (id: number): number[] => (open.has(id) ? [...open].filter((n) => n !== id) : [id]);
  return emails.map((e) => {
    const email = full.get(e.id);
    const unfolded = open.has(e.id) && email !== undefined;
    return ThreadMessage({
      when: fmtDate(e.date),
      who: e.fromName || e.fromAddr,
      snippet: e.snippet,
      sent: sentByMember(e),
      origin: originOf(e),
      unfolded,
      onClick: () => (location.hash = hrefOf(toggled(e.id))),
    }, unfolded ? headOf(email) : undefined, unfolded ? bodyOfMessage(email) : undefined);
  });
}

/** The emails unfolded: those named, else the latest. The reply area answers the latest, whatever is unfolded. */
/** The address of the thread in the list its status puts it in now: a reply or a change may move it, and the reader stays with it. */
const threadNow = async (threadId: number, emailId: number): Promise<string> => {
  const { status } = await readEmail(emailId);
  const box = BOXES_ON_SCREEN.find((b) => (BOXES[b.id] as readonly string[]).includes(status)) ?? BOXES_ON_SCREEN[0]!;
  return `#/${box.path}/${threadId}`;
};

export async function threadDetail(threadId: number, opened: number[] | null, prompts: Prompt[], hrefOf: (opened: number[]) => string): Promise<Child> {
  const emails = await readThread(threadId);
  const latestSummary = emails[emails.length - 1];
  if (!latestSummary) return null;
  // No list in the address: the latest is open. An empty list is every email folded, and stays so.
  const open = new Set(opened ?? [latestSummary.id]);
  // The reply area answers the newest message from the other side: a sent reply is not an answer to itself.
  const answeringSummary = [...emails].reverse().find((e) => !sentByMember(e)) ?? latestSummary;
  const wanted = new Set([latestSummary.id, answeringSummary.id, ...open]);
  const loaded = await Promise.all([...wanted].map((id) => readEmail(id)));
  const full = new Map(loaded.map((e) => [e.id, e] as const));
  const latest = full.get(latestSummary.id)!;
  const answering = full.get(answeringSummary.id)!;
  const done: Done = (message) => {
    toast(message);
    void threadNow(threadId, latestSummary.id).then((href) => (location.hash = href));
  };
  return Reading({ ...threadTop(emails[0]!.subject, latest, done), dock: dockOf(answering, prompts, done) }, boxesOf(emails, open, full, hrefOf));
}
