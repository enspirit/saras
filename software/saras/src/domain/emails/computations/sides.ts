// Pure: whose an email is, seen from the mailbox of its thread, and all that saras says of us and of them. An email has a side: us,
// internal or them; a way tells who is internal and what an internal email counts as; ours, theirs, a thread begun by us, who wrote
// last and what a list holds derive from them, here and nowhere else (decision 0080). The definitions, the ways and the examples
// that hold each are in doc/7-us-and-them.md. Each is a condition on an email of a statement, named by its alias; the
// organisation is a parameter of the statement, $1 unless said.
import type { Side } from '../../../../shared/email.ts';
import type { Conditions } from './conditions.ts';

/** A way of telling the sides: its two answers, of an email that is not us. Each is a condition on that email. */
export interface WayOfTelling {
  name: string;
  /** Whether somebody of the organisation wrote it. */
  internal: (email: string, organization: string) => string;
  /** Whether, internal, it counts as ours. */
  internalIsOurs: (email: string) => string;
}

/** Us is the mailbox of the thread, and nobody else: no email is internal. */
export const MAILBOX: WayOfTelling = { name: 'Mailbox', internal: () => 'FALSE', internalIsOurs: () => 'FALSE' };

/** Us is the organisation: an email written from the address of a mailbox connected in it is internal, and ours (what decision 0048 said). */
export const ORGANISATION: WayOfTelling = {
  name: 'Organisation',
  internal: (email, organization) => `(lower(${email}.from_addr) IN (SELECT lower(o.email) FROM accounts o WHERE o.org_id = ${organization}))`,
  internalIsOurs: () => 'TRUE',
};

/** The ways that are built, by the name the examples give them. */
export const WAYS: WayOfTelling[] = [MAILBOX, ORGANISATION];

/**
 * Us, in every way: its mailbox sent the email (saras did, or a fetch read it in the folder of what the mailbox sent), or it is the
 * copy that mailbox received of one it sent, which carries its Message-ID.
 */
export const us = (email: string): string =>
  `(${email}.sent OR (COALESCE(${email}.message_id, '') <> '' AND EXISTS (SELECT 1 FROM emails k WHERE k.account_id = ${email}.account_id AND k.message_id = ${email}.message_id AND k.sent)))`;

/**
 * Whether an email began a thread of ours: its mailbox sent it, and it answers none (decision 0072). It is what says that we began a
 * thread, and nothing else does: not the order of the dates, which a copy to ourselves or an automatic answer may precede.
 */
export const beginsOurs = (email: string): string => `(${email}.sent AND ${email}.in_reply_to = '')`;

/**
 * What a list of emails holds: those that are not us; what the mailbox sent is read in its thread. But for the email that began a thread
 * nobody answered yet (decision 0072): it is all there is of its thread, and a list holds it until an answer comes.
 */
export const RECEIVED = `(NOT ${us('e')} OR (${beginsOurs('e')} AND NOT EXISTS (SELECT 1 FROM emails y WHERE y.thread_ref = e.thread_ref AND NOT ${us('y')})))`;

/** The same conditions, of the emails a list holds only. */
export const received = (conditions: Conditions): Conditions => ({ sql: [RECEIVED, ...conditions.sql], params: conditions.params });

/** The emails of a thread, the one a reply answers first: the newest that is not us; the newest of all, when all are. */
export const answeredFirst = (email: string): string => `${us(email)} ASC, ${email}.date DESC, ${email}.id DESC`;

/** The emails of a thread, its first one first: the one that began ours, when we began it; the oldest otherwise. One that came with a thread merged into this one begins it for none (decision 0157). */
export const firstFirst = (email: string): string => `(${email}.merged_from IS NOT NULL) ASC, ${beginsOurs(email)} DESC, ${email}.date ASC, ${email}.id ASC`;

/** What a way says of an email: its side, whether it is ours, and whether the newest email of its thread is. */
export interface Sides {
  way: WayOfTelling;
  /** 'us', 'internal' or 'them'. */
  side: (email: string, organization?: string) => string;
  /** Ours: us, or internal and counted as ours. Any other is theirs. */
  ours: (email: string, organization?: string) => string;
  /** Whether the newest email of the thread of email `e` is ours: who wrote last in it. */
  lastIsOurs: string;
}

/** Everything a way changes, derived from its two answers. */
export function sidesBy(way: WayOfTelling): Sides {
  const side = (email: string, organization = '$1'): string => `(CASE WHEN ${us(email)} THEN 'us' WHEN ${way.internal(email, organization)} THEN 'internal' ELSE 'them' END)`;
  const ours = (email: string, organization = '$1'): string => `(${us(email)} OR (${way.internal(email, organization)} AND ${way.internalIsOurs(email)}))`;
  const lastIsOurs = `(SELECT ${ours('y')} FROM emails y WHERE y.thread_ref = e.thread_ref ORDER BY y.date DESC, y.id DESC LIMIT 1)`;
  return { way, side, ours, lastIsOurs };
}

/**
 * The way in use, and the only place that chooses it. It is the organisation's to choose: the day one may, the choice is made here, in
 * the statement, from what the organisation keeps, and no reader changes.
 */
export const SIDES: Sides = sidesBy(MAILBOX);
