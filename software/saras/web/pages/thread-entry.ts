// A thread as its card says it, in a list and on a kanban alike: who it is with (whom we wrote to, when we began it) and where it stands
// between them and us, its title, its last email, its values, when it began and when that last email
// was written, the shared mailbox it is in where there are several, and how many emails it holds.

import type { Attribute } from '../../shared/attribute.ts';
import type { ThreadSummary } from '../../shared/email.ts';
import type { Mailbox } from '../../shared/mailbox.ts';
import { t } from '../i18n.ts';
import { fmtDate, fmtFull, fmtWhen, fresh } from '../i18n/dates.ts';
import { chipFor } from './attribute-values.ts';
import { session } from '../session.ts';
import { changedSince } from './since.ts';
import type { ThreadStateIs } from '../ui/atoms/thread-state.ts';
import type { Child } from '../ui/dom.ts';
import type { ThreadCardEntry } from '../ui/molecules/thread-card.ts';

/** What a card is said among: the mailboxes the member sees, and the attributes its values are of, the organisation's own unless others are given. */
export interface Among {
  mailboxes: Mailbox[];
  attributes?: Attribute[];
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

/** When it began and when its last email was received or sent, how long ago while it is under a day; that email alone, with its time, when it is the only one. */
function datesOf(e: ThreadSummary): ThreadCardEntry['dates'] {
  const sent = e.lastIsOurs;
  if (e.messages < 2) return { last: fresh(e.lastDate, fmtWhen(e.lastDate)), sent, title: t(sent ? 'mailbox.thread.oneSent' : 'mailbox.thread.oneReceived', { when: fmtFull(e.lastDate) }) };
  const said = { started: fmtFull(e.started), last: fmtFull(e.lastDate) };
  return { started: fmtWhen(e.started), last: fresh(e.lastDate, fmtDate(e.lastDate)), sent, title: t(sent ? 'mailbox.thread.lastSent' : 'mailbox.thread.lastReceived', said) };
}

/** The shared mailbox a thread is in, by the name before its domain: said when the member sees several, where it tells them apart. */
const sharedOf = (e: ThreadSummary, mailboxes: Mailbox[]): ThreadCardEntry['shared'] =>
  e.shared && mailboxes.filter((m) => m.shared).length > 1 ? { label: e.mailbox.split('@')[0] ?? e.mailbox, title: e.mailbox } : undefined;

/**
 * Who a thread is with: who began it; when its mailbox did, whom it went to, the first by name and how many others, said as a recipient.
 * A card that named us would tell every conversation we begin apart from none.
 */
function partyOf({ fromName, fromAddr, firstIsOurs, firstTo: [first, ...others] }: ThreadSummary): string {
  if (!firstIsOurs || !first) return fromName || fromAddr;
  return t('mailbox.thread.to', { who: first.name || first.address, others: others.length });
}

/** What changed in a thread since the moment highlighted, in words: emails of theirs that came in, else ours that left and who sent them. */
function freshOf({ changes, messages }: ThreadSummary): ThreadCardEntry['fresh'] {
  if (!changes) return undefined;
  if (changes.theirs) return { label: messages < 2 ? t('since.new') : t('since.newOf', { count: changes.theirs, total: messages }), ours: false };
  return { label: changes.by ? t('since.sentBy', { name: changes.by }) : t('since.sent'), ours: true };
}

/** What the card of a thread says, wherever it is shown. */
export const entryOfThread = (e: ThreadSummary, { mailboxes, attributes }: Among): ThreadCardEntry => ({
  party: partyOf(e),
  title: e.subject || t('mailbox.noSubject'),
  state: { is: lookOf(standing(e)), label: t(STATES[standing(e)]) },
  snippet: e.snippet,
  tags: [valuesOf(e, attributes)],
  dates: datesOf(e),
  count: t('mailbox.thread.count', { count: e.messages }),
  shared: sharedOf(e, mailboxes),
  fresh: freshOf(e),
  faded: changedSince() !== undefined && !e.changes,
});
