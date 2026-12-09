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

/** What was received, not sent by the mailbox: a list of emails holds these; what the mailbox sent is read in its thread. */
export const RECEIVED = 'NOT e.sent';

/** The same conditions, of the emails received only. */
export const received = (conditions: Conditions): Conditions => ({ sql: [RECEIVED, ...conditions.sql], params: conditions.params });
