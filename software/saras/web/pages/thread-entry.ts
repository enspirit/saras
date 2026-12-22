// A thread as its card says it, in a list and on a kanban alike, as a mail app says one (decision 0119): whom it is with, who wrote in it,
// how many emails it holds and when its last one was written; its title (the one a member gave it, else its subject); how that last email
// starts; where it stands between them and us, its values, and the shared mailbox it is in where there are several.

import type { Attribute } from '../../shared/attribute.ts';
import type { LastWord } from '../../shared/board.ts';
import type { ThreadSummary } from '../../shared/email.ts';
import type { Mailbox } from '../../shared/mailbox.ts';
import { t } from '../i18n.ts';
import { fmtDate, fmtFull } from '../i18n/dates.ts';
import { chipFor } from './attribute-values.ts';
import { session } from '../session.ts';
import { changedSince } from './since.ts';
import { withoutGreeting } from './greeting.ts';
import type { ThreadStateIs } from '../ui/atoms/thread-state.ts';
import type { Child } from '../ui/dom.ts';
import type { ThreadCardEntry } from '../ui/molecules/thread-card.ts';

/**
 * What a card is said among: the mailboxes the member sees, and the attributes its values are of, the organisation's own unless others
 * are given; and who wrote last, when every card of its board says it alike, which a card then leaves unsaid.
 */
export interface Among {
  mailboxes: Mailbox[];
  attributes?: Attribute[];
  lastWord?: LastWord;
}

/** The values a thread has for the organisation's own attributes, each as a small chip. */
export const valuesOf = (e: ThreadSummary, attributes: Attribute[] = session.attributes): Child => attributes.filter((a) => !a.system).map((a) => chipFor(a, e.attributes[a.key]?.value, true));

/**
 * Where it stands: what waits to be sent comes first, and says who wrote it: the AI, for as long as its proposal stands as it wrote it,
 * kept as a draft or not; us, from the first change a member makes. A reply that was sent and has not left yet comes before all. Then who wrote last.
 */
function standing(e: ThreadSummary): keyof typeof STATES {
  if (e.replyMode === 'leaving') return 'leaving';
  if (e.replyMode === 'draft') return e.proposed ? 'ai' : 'draft';
  if (e.proposed && !e.replyMode && !e.lastIsOurs) return 'ai';
  return e.lastIsOurs ? 'ours' : 'theirs';
}

const STATES = { theirs: 'mailbox.thread.theirs', ours: 'mailbox.thread.ours', draft: 'mailbox.thread.drafting', ai: 'mailbox.thread.proposed', leaving: 'mailbox.thread.sending' } as const;

/** How a state looks: a reply that is leaving is not done yet, as a draft is not. */
const lookOf = (is: keyof typeof STATES): ThreadStateIs => (is === 'leaving' ? 'draft' : is);

/** When its last email was received or sent, as a mail app says it: its time today, its day otherwise; whether it was sent, and when the thread began, where the pointer rests. */
function datesOf(e: ThreadSummary): ThreadCardEntry['dates'] {
  const sent = e.lastIsOurs;
  if (e.messages < 2) return { last: fmtDate(e.lastDate), title: t(sent ? 'mailbox.thread.oneSent' : 'mailbox.thread.oneReceived', { when: fmtFull(e.lastDate) }) };
  return { last: fmtDate(e.lastDate), title: t(sent ? 'mailbox.thread.lastSent' : 'mailbox.thread.lastReceived', { started: fmtFull(e.started), last: fmtFull(e.lastDate) }) };
}

/** The shared mailbox a thread is in, by the name before its domain: said when the member sees several, where it tells them apart. */
const sharedOf = (e: ThreadSummary, mailboxes: Mailbox[]): ThreadCardEntry['shared'] =>
  e.shared && mailboxes.filter((m) => m.shared).length > 1 ? { label: e.mailbox.split('@')[0] ?? e.mailbox, title: e.mailbox } : undefined;

/** Whom a thread is with, by name: who began it, or the first it went to when we did. */
function withWhom({ fromName, fromAddr, firstIsOurs, firstTo: [first] }: ThreadSummary): string {
  return firstIsOurs && first ? first.name || first.address : fromName || fromAddr;
}

/**
 * Who wrote in a thread, as its first line says it: whom it is with, then who wrote its last email when that is someone else, so that the card
 * changes as soon as somebody answers. A thread we began and nobody answered yet says whom it went to, *To Michel*, and how many others.
 */
function partyOf(e: ThreadSummary): string {
  const [first, ...others] = e.firstTo;
  if (e.messages < 2 && e.firstIsOurs && first) return t('mailbox.thread.to', { who: first.name || first.address, others: others.length });
  const last = e.lastFromName || e.lastFromAddr;
  return last && last !== withWhom(e) ? `${withWhom(e)}, ${last}` : withWhom(e);
}

/** What changed in a thread since the moment highlighted, in words: emails of theirs that came in, else ours that left and who sent them. */
function freshOf({ changes, messages }: ThreadSummary): ThreadCardEntry['fresh'] {
  if (!changes) return undefined;
  if (changes.theirs) return { label: messages < 2 ? t('since.new') : t('since.newOf', { count: changes.theirs, total: messages }), ours: false };
  return { label: changes.by ? t('since.sentBy', { name: changes.by }) : t('since.sent'), ours: true };
}

/** How many emails of a thread are unread, in words, which its card says while nothing is highlighted: none once it is read (decision 0112). */
const unreadOf = ({ unread, messages }: ThreadSummary): ThreadCardEntry['fresh'] =>
  unread ? { label: messages < 2 ? t('since.unreadOne') : t('since.unreadOf', { count: unread, total: messages }), ours: false, unread: true } : undefined;

/** What the card of a thread says, wherever it is shown. */
export const entryOfThread = (e: ThreadSummary, { mailboxes, attributes, lastWord }: Among): ThreadCardEntry => ({
  title: e.title || e.subject || t('mailbox.noSubject'),
  with: withWhom(e),
  party: partyOf(e),
  state: standing(e) === lastWord ? undefined : { is: lookOf(standing(e)), label: t(STATES[standing(e)]) },
  snippet: withoutGreeting(e.snippet),
  tags: [valuesOf(e, attributes)],
  dates: datesOf(e),
  emails: { count: e.messages, label: t('mailbox.thread.count', { count: e.messages }) },
  shared: sharedOf(e, mailboxes),
  fresh: changedSince() ? freshOf(e) : unreadOf(e),
  faded: changedSince() !== undefined && !e.changes,
});
