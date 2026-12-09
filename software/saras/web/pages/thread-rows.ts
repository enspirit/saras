// The sheet of a thread: its emails as rows, the middle of a long thread behind its number, and,
// under the email it answers, the reply: the row of a draft that waits, of the proposal the AI
// prepared, or of the reply being written, whose page is the reply area. Where no reply waits for
// the latest email, the sheet ends with Reply (decision 0055).

import type { EmailSummary, EmailWithItsReply } from '../../shared/email.ts';
import type { Reply } from '../../shared/reply.ts';
import { t } from '../i18n.ts';
import { fmtDate, fmtWhen } from '../i18n/dates.ts';
import { me } from '../session.ts';
import { Button } from '../ui/atoms/button.ts';
import { Chip } from '../ui/atoms/chip.ts';
import { RichText } from '../ui/atoms/text.ts';
import type { Child } from '../ui/dom.ts';
import { ThreadFold, ThreadFoot, ThreadMessage, ThreadMessages } from '../ui/molecules/thread-message.ts';
import type { ThreadMessageAction, ThreadMessageRow, ThreadMessageUnfolded } from '../ui/molecules/thread-message.ts';
import { replyableAt } from './marks.ts';
import { called } from './people.ts';
import { draftUnder, originalOf } from './reading.ts';
import { draftOf } from './reply-in-progress.ts';
import { placesOf } from './thread-fold.ts';
import { showAt } from './thread-shown.ts';
import type { Shown } from './thread-shown.ts';

/** The address of the thread with the reply area open under an email, which unfolds beside those that are. */
const answering = (shown: Shown, id: number): string => shown.at({ open: [...new Set([...shown.open, id])], answered: id });

/** Reply, on an email received, where a reply is written: the reply area opens under that email, and the button of the one being answered is pressed. */
const replyTo = (e: EmailSummary, shown: Shown): ThreadMessageAction | undefined =>
  e.sent || !replyableAt(e.status) ? undefined : { icon: 'reply', label: t('reading.reply'), pressed: e.id === shown.answered?.id, onClick: () => showAt(answering(shown, e.id)) };

/** The row of an email: a click on a folded one opens it alone, a click on the open one folds it. */
function rowOf(e: EmailSummary, shown: Shown): ThreadMessageRow {
  const toggled = shown.open.has(e.id) ? [...shown.open].filter((id) => id !== e.id) : [e.id];
  return {
    who: e.fromName || e.fromAddr, snippet: e.snippet, when: fmtDate(e.date),
    sent: e.sent, way: t(e.sent ? 'reading.sent' : 'reading.received'),
    onClick: () => (location.hash = shown.at({ open: toggled })),
    action: replyTo(e, shown),
  };
}

/** An email unfolded: from which address, when, to whom, its files, then what it says. A sent reply is an email of its own, so no reply is shown inside another; a draft is, in a step no reply is written from. */
function unfoldedOf(email: EmailWithItsReply): ThreadMessageUnfolded {
  const names = (list: { name: string; address: string }[]): string => list.map((a) => a.name || a.address).join(', ');
  const to = names(email.to) || email.mailbox;
  const files = email.attachments.map((a, place) => Chip(a.name || a.type, { icon: 'paperclip', href: email.attachmentsOpen ? `/api/emails/${email.id}/attachments/${place}` : undefined }));
  return {
    address: email.fromName ? email.fromAddr : undefined,
    when: fmtWhen(email.date),
    to: email.cc.length ? t('reading.toCc', { to, cc: names(email.cc) }) : t('reading.to', { to }),
    files: files.length ? files : undefined,
    body: [originalOf(email), draftUnder(email, replyableAt(email.status))],
  };
}

/** An email as a row of the sheet, unfolded where the address says so. */
function emailOf(e: EmailSummary, shown: Shown): HTMLElement {
  const email = shown.open.has(e.id) ? shown.full.get(e.id) : undefined;
  return ThreadMessage(rowOf(e, shown), email && unfoldedOf(email));
}

/** The member, as the rows of what they write name them. */
const myName = (): string => called(me().name, me().email);

/** The first words of a text written as HTML, its paragraphs apart. */
const wordsOf = (html: string): string => [...RichText(html).childNodes].map((node) => node.textContent).join(' ');

/** What waits under an email for a member to finish it, as a row that steps back as a sent one does: a click resumes it in the reply area. */
function waitingRow(email: EmailWithItsReply, shown: Shown, said: Required<Pick<ThreadMessageRow, 'who' | 'snippet' | 'when' | 'glyph' | 'state'>>): HTMLElement {
  const resume = (): void => showAt(answering(shown, email.id));
  return ThreadMessage({ ...said, sent: true, way: said.state.label, onClick: resume, action: { icon: 'pencil', label: t('reading.resume'), onClick: resume } });
}

/** The draft kept for an email: whose it is (in a shared mailbox, not necessarily the reader's), its first words, when it was kept. */
function draftRow(email: EmailWithItsReply, draft: Reply, shown: Shown): HTMLElement {
  const who = draft.by && draft.by !== me().email ? called(draft.byName, draft.by) : myName();
  return waitingRow(email, shown, { who, snippet: draft.finalText || wordsOf(draft.finalHtml), when: fmtDate(draft.sentAt), glyph: 'pencil', state: { label: t('reading.draft'), is: 'draft' } });
}

/** The proposal the AI prepared for an email nobody answered yet: its first words. */
const proposalRow = (email: EmailWithItsReply, html: string, shown: Shown): HTMLElement =>
  waitingRow(email, shown, { who: t('reading.prepared'), snippet: wordsOf(html), when: '', glyph: 'sparkles', state: { label: t('reading.byAi'), is: 'ai' } });

/** The reply being written, as a row under the email it answers: the reply area is its page, and Close folds it back to the draft kept. */
export function replyRow(shown: Shown, answered: EmailWithItsReply, area: HTMLElement): HTMLElement {
  const said = answered.id === shown.latest.id ? t('reading.replyingTo', { name: answered.fromName || answered.fromAddr }) : t('reading.replyingToEarlier', { when: fmtWhen(answered.date) });
  return ThreadMessage(
    { who: myName(), snippet: '', when: '', sent: true, glyph: 'pencil', way: t('reading.beingWritten'), action: { icon: 'x', label: t('reading.close'), onClick: () => showAt(shown.at({ answered: null })) } },
    { address: said, when: '', body: area, flush: true },
  );
}

/** What waits for an email read whole, where a reply is written: its draft, else the proposal prepared for it when nobody answered it. */
function waitingFor(email: EmailWithItsReply | undefined, shown: Shown): Child {
  if (!email || !replyableAt(email.status)) return null;
  const draft = draftOf(email);
  if (draft) return draftRow(email, draft, shown);
  return email.id === shown.latest.id && email.proposal && !email.reply ? proposalRow(email, email.proposal.html, shown) : null;
}

/** Under an email: the reply being written when it answers that one, else what waits for it. */
const underOf = (e: EmailSummary, shown: Shown, writing: Child): Child => (e.id === shown.answered?.id ? writing : waitingFor(shown.full.get(e.id), shown));

/** The end of the sheet, where a reply is written: Reply, to the latest email received, unless its reply is being written or waits under it already. */
function footOf(shown: Shown): Child {
  const { latest, answered } = shown;
  if (!replyableAt(latest.status) || answered?.id === latest.id || waitingFor(latest, shown)) return null;
  return ThreadFoot(Button(t('reading.replyToName', { name: latest.fromName || latest.fromAddr }), { icon: 'reply', onClick: () => showAt(answering(shown, latest.id)) }));
}

/** The emails folded behind their number: a click makes every email of the thread a row. */
const foldOf = (count: number, shown: Shown): HTMLElement => ThreadFold(count, t('reading.folded'), t('reading.unfold', { count }), () => showAt(shown.at({ whole: true })));

/**
 * The sheet of the thread, and the row of its last email. `writing` is the row of the reply being written, which goes under the email it answers.
 * Behind the number of a long thread, never an email unfolded, answered, or with a draft waiting.
 */
export function sheetOf(shown: Shown, writing: Child): { sheet: Child; last: HTMLElement } {
  const kept = (e: EmailSummary): boolean => shown.whole || shown.open.has(e.id) || e.id === shown.answered?.id || e.replyMode === 'draft';
  const last = emailOf(shown.emails[shown.emails.length - 1]!, shown);
  const row = (e: EmailSummary): HTMLElement => (e.id === shown.emails[shown.emails.length - 1]!.id ? last : emailOf(e, shown));
  const rows = placesOf(shown.emails, kept).map((place) => ('folded' in place ? foldOf(place.folded.length, shown) : [row(place.email), underOf(place.email, shown, writing)]));
  return { sheet: ThreadMessages(rows, footOf(shown)), last };
}
