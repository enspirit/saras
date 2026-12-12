// Pure: what is asked of the emails a member may see, as conditions on the emails table. A box, a
// search and the filter of a board each say theirs so; the state of the emails reads them.

/** Conditions on the emails table (aliased `e`), with their parameters. */
export interface Conditions {
  sql: string[];
  params: unknown[];
}

/** A text to find anywhere in a column: `%`, `_` and the escape character itself are taken literally. */
export const containing = (text: string): string => '%' + text.replace(/[\\%_]/g, (special) => '\\' + special) + '%';

/** Two sets of conditions as one: those of `more` follow, so their parameters must have been numbered after the first. */
export const both = (one: Conditions, more: Conditions): Conditions => ({ sql: [...one.sql, ...more.sql], params: [...one.params, ...more.params] });

/**
 * Whether an email began a thread of ours: its mailbox sent it, and it answers none (decision 0072). It is what says that we began a
 * thread, and nothing else does: not the order of the dates, which a copy to ourselves or an automatic answer may precede. Said once, here.
 */
export const beginsOurs = (email: string): string => `(${email}.sent AND ${email}.in_reply_to = '')`;

/**
 * What was received, not sent by the mailbox: a list of emails holds these; what the mailbox sent is read in its thread. But for the
 * email that began a thread nobody answered yet (decision 0072): it is all there is of its thread, and a list holds it until an answer comes.
 */
export const RECEIVED = `(NOT e.sent OR (${beginsOurs('e')} AND NOT EXISTS (SELECT 1 FROM emails y WHERE y.thread_ref = e.thread_ref AND NOT y.sent)))`;

/** The same conditions, of the emails received only. */
export const received = (conditions: Conditions): Conditions => ({ sql: [RECEIVED, ...conditions.sql], params: conditions.params });

/** Ours: an email the mailbox sent, or one written from the address of a mailbox connected in the organisation, which is $1. Any other is somebody else's. */
export const ours = (email: string): string => `(${email}.sent OR lower(${email}.from_addr) IN (SELECT lower(o.email) FROM accounts o WHERE o.org_id = $1))`;

/** Whether the newest email of the thread of an email is ours: who wrote last in it. */
export const LAST_IS_OURS = `(SELECT ${ours('y')} FROM emails y WHERE y.thread_ref = e.thread_ref ORDER BY y.date DESC, y.id DESC LIMIT 1)`;
