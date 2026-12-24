// Pure: the thread an email belongs to, among the emails of one mailbox. The provider's thread
// when it gives one (Gmail, Microsoft Graph); otherwise the first Message-ID of References, which
// names the root of the conversation; otherwise the Message-ID In-Reply-To names, the email it
// answers; otherwise the email's own Message-ID; otherwise the email alone.
// Where In-Reply-To answers an email kept already, keepFetched joins that email's thread rather
// than this key (the parent may be a reply of its own). The migration that gives the emails kept
// before their thread (migrations/0017-emails-belong-to-a-thread.ts) computes the same key in SQL
// for the emails it has: those kept before In-Reply-To was kept, which have no answer to read.
import type { ThreadHeaders } from '../../model/email.ts';
import type { ValueOfEmail } from '../../../../shared/attribute.ts';
import type { ListHeaders, RuleKind } from '../../../../shared/rule.ts';
import type { MachineHeaders } from '../../../../shared/machine.ts';
import type { StepKey } from '../../../../shared/workflow.ts';

export const threadKeyOf = (email: ThreadHeaders): string => {
  if (email.threadId) return `p:${email.threadId}`;
  const root = email.refs.trim().split(/\s+/)[0];
  if (root) return `m:${root}`;
  const parent = (email.inReplyTo || '').trim().split(/\s+/)[0];
  if (parent) return `m:${parent}`;
  if (email.messageId) return `m:${email.messageId}`;
  return `e:${email.providerId}`;
};

const first = (ids: string | null | undefined): string => (ids || '').trim().split(/\s+/)[0] ?? '';

/** Where an email looks for its thread: the email it answers, when it has no References to name its thread by; and its key. */
export interface Sought {
  parent: string;
  key: string;
}

export const soughtBy = (email: ThreadHeaders): Sought => ({ parent: email.refs.trim() ? '' : first(email.inReplyTo), key: threadKeyOf(email) });

/** The threads kept that a batch of emails looks for: by the Message-ID of an email of theirs, and by their key. */
export interface ThreadsFound {
  byMessage: Map<string, number>;
  byKey: Map<string, number>;
  /** Of those found that were merged into another, the thread that took each: it is the one an email that joins them is in (decision 0157). */
  taker?: Map<number, number>;
}

/** The thread of an email of a batch: one that is kept, by its number; or one to start, by its key. */
export type Placed = { id: number; key?: undefined } | { key: string; id?: undefined };

/**
 * A thread a batch starts, by its key: the step a rule gives it and which rule, or nothing of either, and it is to sort; and the
 * values a rule gives it, each saying which rule (decision 0071).
 */
export interface Starting {
  key: string;
  status?: StepKey;
  rule?: RuleKind;
  values?: Record<string, ValueOfEmail>;
  /** Which sorting line gave each of these, by the key of the attribute, the step among them (decision 0156). */
  lines?: Record<string, number>;
  /** The address the rule that spoke forwards its first email to, and the member it forwards as: who wrote the line (decision 0154). */
  forward?: Forward;
}

/** A forward a rule asks of the email that starts a thread: to whom, as which member. */
export interface Forward {
  to: string;
  by: number;
}

/** An email of theirs that joins a thread kept before its batch: its thread, who wrote it, its subject, who it was sent to and its headers (decision 0096). */
export interface Joining {
  thread: number;
  fromAddr: string;
  subject: string;
  recipients?: string[];
  headers?: ListHeaders & MachineHeaders;
}

/**
 * The thread of each email of a batch, in its order: the one of the email it answers, kept or earlier in the batch; else the one
 * of its key, kept or started by an earlier one. So the oldest come first: an answer finds what it answers.
 */
export function placedIn(emails: ThreadHeaders[], found: ThreadsFound): Placed[] {
  const earlier = new Map<string, Placed>();
  return emails.map((email) => {
    const { parent, key } = soughtBy(email);
    const answered = parent ? (found.byMessage.has(parent) ? { id: found.byMessage.get(parent)! } : earlier.get(parent)) : undefined;
    const placed: Placed = answered ?? (found.byKey.has(key) ? { id: found.byKey.get(key)! } : { key });
    if (email.messageId) earlier.set(email.messageId, placed);
    return placed;
  });
}

/** The same emails, each in the thread that holds it: the one that took its thread, when one did. What joins it, the rules and the mailbox are asked of that one. */
export const heldIn = ({ taker }: ThreadsFound, placed: Placed[]): Placed[] => placed.map((one) => (one.id === undefined ? one : { id: taker?.get(one.id) ?? one.id }));

/** The Message-IDs an email names as what it answers: its References, and the one of In-Reply-To. */
const namedBy = (email: ThreadHeaders): string[] => `${email.refs} ${email.inReplyTo || ''}`.split(/\s+/).filter(Boolean);

/**
 * What the emails that start a thread answer: the messages they name, and the thread their host puts them in. The mailbox may have
 * sent one of those before they arrived, which a mark has passed: it is asked for by these (decision 0061).
 */
export interface Answered {
  messages: string[];
  threads: string[];
}

export const NOTHING_ANSWERED: Answered = { messages: [], threads: [] };

const distinct = (values: string[]): string[] => [...new Set(values)];
export const answeredToo = (a: Answered, b: Answered): Answered => ({ messages: distinct([...a.messages, ...b.messages]), threads: distinct([...a.threads, ...b.threads]) });

/** How many messages, or threads, a mailbox is asked for in one question: beyond, what it sent is read again from its top instead. */
export const ANSWERED_MAX = 20;
export const tooMany = ({ messages, threads }: Answered): boolean => messages.length > ANSWERED_MAX || threads.length > ANSWERED_MAX;
export const nothingAnswered = ({ messages }: Answered): boolean => messages.length === 0;

/**
 * What a batch of emails answers that saras does not hold: of each thread the batch starts, the first email, when it names
 * something. An email that joins a thread kept names nothing new: what the mailbox sent in it was wanted already.
 */
export function answeredBy(emails: ThreadHeaders[], placed: Placed[]): Answered {
  const started = new Set<string>();
  const first = emails.filter((_, i) => {
    const { key } = placed[i]!;
    return key !== undefined && !started.has(key) && Boolean(started.add(key));
  });
  const answering = first.filter((email) => namedBy(email).length > 0);
  return { messages: distinct(answering.flatMap(namedBy)), threads: distinct(answering.flatMap((email) => email.threadId ?? [])) };
}
