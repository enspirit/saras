// The sheet of a thread: its emails as rows, the middle of a long thread behind its number, and
// the reply: the row of a draft that waits, of the proposal the AI prepared, or of the reply being
// written, whose page is the reply area. Reply, at the end of the sheet, goes on with the thread:
// the reply is written there, under the last email even when it is ours, and answers the latest
// email received. Reply, on the row of one email, writes the reply to that email under it
// (decision 0055).

import { isUs } from '../../shared/email.ts';
import type { EmailSummary, EmailWithItsReply } from '../../shared/email.ts';
import type { Reply } from '../../shared/reply.ts';
import { t } from '../i18n.ts';
import { fmtDate, fmtWhen } from '../i18n/dates.ts';
import { me } from '../session.ts';
import { smallScreen } from '../navigation.ts';
import { Button } from '../ui/atoms/button.ts';
import { Chip } from '../ui/atoms/chip.ts';
import { RichText } from '../ui/atoms/text.ts';
import type { Child } from '../ui/dom.ts';
import { ThreadFold, ThreadFoot, ThreadMessage, ThreadMessages, ThreadSince } from '../ui/molecules/thread-message.ts';
import type { ThreadStateIs } from '../ui/atoms/thread-state.ts';
import type { ThreadMessageAction, ThreadMessageRow, ThreadMessageUnfolded } from '../ui/molecules/thread-message.ts';
import { called } from './people.ts';
import { draftUnder, originalOf } from './reading.ts';
import { draftOf } from './reply-in-progress.ts';
import { leavingOf, leavingRow } from './reply-leaving.ts';
import type { Leaves } from './reply-leaving.ts';
import type { Written } from './replying.ts';
import { placesOf } from './thread-fold.ts';
import { AT_END, showAt, sinceTheMoment } from './thread-shown.ts';
import { changedSince } from './since.ts';
import type { Shown } from './thread-shown.ts';

/** The last email of the thread. */
const lastOf = (shown: Shown): EmailSummary => shown.emails[shown.emails.length - 1]!;

/** The address of the thread with the reply to one email written under it: that email unfolds, beside those that are. */
const answering = (shown: Shown, id: number): string => shown.at({ open: [...new Set([...shown.open, id])], answered: id, toAll: false });

/** The address of the thread with the reply that goes on with it written at its end, the thread left as it is read; `toAll`, addressed to everyone the email went to. */
const goingOn = (shown: Shown, toAll = false): string => shown.at({ answered: AT_END, toAll });

/** Reply, on an email received, where a reply is written and none is leaving: the reply to that very email is written under it, and the button of the one being answered is pressed. */
const replyTo = (e: EmailSummary, shown: Shown): ThreadMessageAction | undefined =>
  isUs(e) || e.replyMode === 'leaving' || !shown.replies(e.status) ? undefined : { icon: 'reply', label: t('reading.reply'), pressed: e.id === shown.answered?.id, onClick: () => showAt(answering(shown, e.id)) };

/** What the sheet offers of an email beside Reply, once it is unfolded, as it was read whole: Forward, and a rule for its sender; on a phone, Reply among them, `reply`. */
export type OfEmail = (e: EmailSummary | EmailWithItsReply, reply?: ThreadMessageAction) => Child;

/**
 * The row of an email: a click on a folded one opens it alone, a click on the open one folds it. On a phone, Reply is in the menu of the
 * email unfolded, and a folded one offers nothing: every date stands at the end of its row (decision 0120).
 */
function rowOf(e: EmailSummary, shown: Shown, offered: OfEmail): ThreadMessageRow {
  const toggled = shown.open.has(e.id) ? [...shown.open].filter((id) => id !== e.id) : [e.id];
  const small = smallScreen();
  return {
    who: e.fromName || e.fromAddr, snippet: e.snippet, when: fmtDate(e.date),
    sent: isUs(e), way: t(isUs(e) ? 'reading.sent' : 'reading.received'),
    unread: !e.read && !shown.open.has(e.id),
    onClick: () => (location.hash = shown.at({ open: toggled })),
    action: small ? undefined : replyTo(e, shown),
    more: shown.open.has(e.id) && offered(shown.full.get(e.id) ?? e, small ? replyTo(e, shown) : undefined),
  };
}

const names = (list: { name: string; address: string }[]): string => list.map((a) => a.name || a.address).join(', ');

/** To whom an email went, as its reader may know it: a blind copy is told of an email the mailbox sent, to its members alone. */
function toOf(email: EmailWithItsReply): string {
  const to = names(email.to) || email.mailbox;
  return [t('reading.to', { to }), email.cc.length && t('reading.cc', { cc: names(email.cc) }), email.bcc.length && t('reading.bcc', { bcc: names(email.bcc) })].filter(Boolean).join(' · ');
}

/** An email unfolded: from which address, when, to whom, its files, then what it says. A sent reply is an email of its own, so no reply is shown inside another; a draft is, in a step no reply is written from. */
function unfoldedOf(email: EmailWithItsReply, shown: Shown, fills: boolean): ThreadMessageUnfolded {
  const files = email.attachments.map((a, place) => Chip(a.name || a.type, { icon: 'paperclip', href: email.attachmentsOpen ? `/api/emails/${email.id}/attachments/${place}` : undefined }));
  return {
    address: email.fromName ? email.fromAddr : undefined,
    when: fmtWhen(email.date),
    to: toOf(email),
    files: files.length ? files : undefined,
    body: [originalOf(email), draftUnder(email, shown.replies(email.status))],
    fills,
  };
}

/** An email as a row of the sheet, unfolded where the address says so; `fills`, it takes what the place it is read in leaves free. */
function emailOf(e: EmailSummary, shown: Shown, offered: OfEmail, fills = false): HTMLElement {
  const email = shown.open.has(e.id) ? shown.full.get(e.id) : undefined;
  return ThreadMessage(rowOf(e, shown, offered), email && unfoldedOf(email, shown, fills));
}

/**
 * The email that takes what the place it is read in leaves free: the last one unfolded, while no reply is written, which would want that room.
 * None on a phone: there the thread scrolls as one, its emails as tall as their text, and its foot under them (decision 0125).
 */
const fillingOf = (shown: Shown, writing: Child): number | undefined => (writing || smallScreen() ? undefined : shown.emails.findLast((e) => shown.open.has(e.id))?.id);

/** The member, as the rows of what they write name them. */
const myName = (): string => called(me().name, me().email);

/** The first words of a text written as HTML, its paragraphs apart. */
const wordsOf = (html: string): string => [...RichText(html).childNodes].map((node) => node.textContent).join(' ');

/** The address of the thread with what waits for an email resumed in the reply area: at its end for the latest received, else under that email. */
export const resumingAt = (email: EmailWithItsReply, shown: Shown): string => (email.id === shown.latest.id ? goingOn(shown) : answering(shown, email.id));

/** What waits for an email, for a member to finish it, as a row of ours, hollow as a sent one is: a click resumes it in the reply area, where it waits. */
function waitingRow(email: EmailWithItsReply, shown: Shown, said: Required<Pick<ThreadMessageRow, 'who' | 'snippet' | 'when' | 'glyph'>> & { state: { label: string; is: ThreadStateIs } }): HTMLElement {
  const resume = (): void => showAt(resumingAt(email, shown));
  return ThreadMessage({ ...said, sent: true, way: said.state.label, onClick: resume, action: { icon: 'pencil', label: t('reading.resume'), onClick: resume } });
}

/** The draft kept for an email: whose it is (in a shared mailbox, not necessarily the reader's), its first words, when it was kept. */
function draftRow(email: EmailWithItsReply, draft: Reply, shown: Shown): HTMLElement {
  const who = draft.by && draft.by !== me().email ? called(draft.byName, draft.by) : myName();
  // A draft that was sent and did not leave says so, and why, in the place of its first words.
  const said = draft.notSent ? { snippet: t(`server.${draft.notSent}`), label: t('reading.notSent') } : { snippet: draft.finalText || wordsOf(draft.finalHtml), label: t('reading.draft') };
  return waitingRow(email, shown, { who, snippet: said.snippet, when: fmtDate(draft.sentAt), glyph: 'pencil', state: { label: said.label, is: 'draft' } });
}

/** The proposal the AI prepared for an email nobody answered yet: its first words. */
const proposalRow = (email: EmailWithItsReply, html: string, shown: Shown): HTMLElement =>
  waitingRow(email, shown, { who: t('reading.prepared'), snippet: wordsOf(html), when: '', glyph: 'sparkles', state: { label: t('reading.byAi'), is: 'ai' } });

/** The reply being written, as a row of the thread, which says whom it answers and, in its head, whether it answers them all: the reply area is its page. It stays until it is sent or discarded. */
export function replyRow(shown: Shown, answered: EmailWithItsReply, { area, choice }: Written): HTMLElement {
  const said = answered.id === shown.latest.id ? t('reading.replyingTo', { name: answered.fromName || answered.fromAddr }) : t('reading.replyingToEarlier', { when: fmtWhen(answered.date) });
  return ThreadMessage(
    { who: myName(), snippet: '', when: '', sent: true, glyph: 'pencil', way: t('reading.beingWritten'), control: choice },
    { address: said, when: '', body: area, flush: true },
  );
}

/**
 * What waits for an email read whole: its reply that is leaving, wherever its thread stands; where a reply is written, its draft,
 * else the proposal prepared for it when nobody answered it. Without `leaves`, a reply that is leaving is no row: whoever asks counts nothing.
 */
function waitingFor(email: EmailWithItsReply | undefined, shown: Shown, leaves?: Leaves): Child {
  const leaving = leavingOf(email);
  if (email && leaving) return leaves ? leavingRow(email, leaving, leaves) : null;
  if (!email || !shown.replies(email.status)) return null;
  const draft = draftOf(email);
  if (draft) return draftRow(email, draft, shown);
  return email.id === shown.latest.id && email.proposal && !email.reply ? proposalRow(email, email.proposal.html, shown) : null;
}

/**
 * Under an email: what waits for it, then the reply being written there. What waits for the latest email received waits at the end of the thread,
 * under its last email, where Reply would write it; the reply being written stands there too, unless the Reply button of one email asked for it under that email.
 */
function underOf(e: EmailSummary, shown: Shown, writing: Child, leaves: Leaves): Child {
  const { latest, answered, atEnd } = shown;
  const last = lastOf(shown).id;
  const waitHere = [...new Set(e.id === last ? [e.id, latest.id] : [e.id])].filter((id) => id !== answered?.id && (id === latest.id ? last : id) === e.id);
  return [waitHere.map((id) => waitingFor(shown.full.get(id), shown, leaves)), answered && e.id === (atEnd ? last : answered.id) && writing];
}

/**
 * The end of the sheet, where a reply is written: Reply, which goes on with the thread and answers the latest email received, unless that reply
 * is being written, waits there already or is leaving; and Reply all, when that email went to others too. `aside` is what the thread offers beside a reply.
 */
function footOf(shown: Shown, aside: Child): Child {
  const { latest, answered } = shown;
  if (!shown.replies(latest.status) || answered?.id === latest.id || leavingOf(latest) || waitingFor(latest, shown)) return null;
  return ThreadFoot(
    Button(t('reading.reply'), { icon: 'reply', onClick: () => showAt(goingOn(shown)) }),
    latest.recipientsAll.cc.length > 0 && Button(t('reading.replyAll'), { icon: 'reply-all', onClick: () => showAt(goingOn(shown, true)) }),
    aside,
  );
}

/** The emails folded behind their number: a click makes every email of the thread a row. */
const foldOf = (count: number, shown: Shown): HTMLElement => ThreadFold(count, t('reading.folded'), t('reading.unfold', { count }), () => showAt(shown.at({ whole: true })));

/**
 * The sheet of the thread, and the row of its last email. `writing` is the row of the reply being written, which goes under the email it answers.
 * The last email unfolded takes the height the place it is read in leaves free, unless a reply is being written.
 * `aside` is what its foot offers beside a reply, `offered` what an email unfolded offers beside Reply. Behind the number of a long thread, never
 * an email unfolded, answered, written since the moment highlighted (a band above the first of those), or with a draft waiting or a reply leaving;
 * `leaves` is what follows what becomes of that reply.
 */
export function sheetOf(shown: Shown, writing: Child, leaves: Leaves, aside: Child = null, offered: OfEmail = () => null): { sheet: Child; last: HTMLElement } {
  const since = sinceTheMoment(shown.emails);
  const kept = (e: EmailSummary): boolean => shown.whole || shown.open.has(e.id) || since.includes(e) || e.id === shown.answered?.id || e.replyMode === 'draft' || e.replyMode === 'leaving';
  const fills = fillingOf(shown, writing);
  const last = emailOf(lastOf(shown), shown, offered, lastOf(shown).id === fills);
  const row = (e: EmailSummary): HTMLElement => (e.id === lastOf(shown).id ? last : emailOf(e, shown, offered, e.id === fills));
  const line = (e: EmailSummary): Child => e === since[0] && ThreadSince(t('since.line', { when: fmtWhen(changedSince()!.toISOString()) }));
  const rows = placesOf(shown.emails, kept).map((place) => ('folded' in place ? foldOf(place.folded.length, shown) : [line(place.email), row(place.email), underOf(place.email, shown, writing, leaves)]));
  return { sheet: ThreadMessages(rows, footOf(shown, aside)), last };
}
