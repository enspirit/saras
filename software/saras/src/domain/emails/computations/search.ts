// Pure: what a member searches in a list of emails, as conditions on the emails table. Each word
// must be found somewhere among who sent the email, its subject and its text, in any case.
import type { WhoseTurn } from '../../../../shared/board.ts';
import type { View } from '../../../../shared/email.ts';
import { both, containing } from './conditions.ts';
import type { Conditions } from './conditions.ts';
import { boxOf } from './boxes.ts';
import { SIDES, answeredFirst } from './sides.ts';
import { waitsFor } from './waiting.ts';

/** Longer than this, a search is cut: it is typed, not pasted from an email. */
export const SEARCH_MAX = 200;

/** The search asked for, trimmed: nothing when none was. */
export const searchGiven = (value: unknown): string => (typeof value === 'string' ? value.trim().slice(0, SEARCH_MAX) : '');

/** The words searched, each a condition of its own. */
export const wordsOf = (search: string): string[] => search.split(/\s+/).filter(Boolean);

/** The conditions a search puts on emails, its parameters numbered from `first`: one per word, which any of the four columns may hold. */
export function searchConditions(search: string, first: number): Conditions {
  const words = wordsOf(search);
  return {
    sql: words.map((_, index) => {
      const n = `$${first + index}`;
      return `(e.from_name ILIKE ${n} OR e.from_addr ILIKE ${n} OR e.subject ILIKE ${n} OR e.body_text ILIKE ${n})`;
    }),
    params: words.map(containing),
  };
}

/**
 * Whether a reply waits to be sent in the thread of email `e` (computations/waiting.ts), for the email a reply answers: the newest that is
 * not ours, found once.
 */
const DRAFTING = `((SELECT ${waitsFor('w.id', SIDES.lastIsOurs)} FROM emails w WHERE w.id = (SELECT y.id FROM emails y WHERE y.thread_ref = e.thread_ref ORDER BY ${answeredFirst('y')} LIMIT 1)) IS TRUE)`;

/** That the thread of email `e` is unread, as its card counts it: one of its emails is (decision 0112). */
const UNREAD = 'EXISTS (SELECT 1 FROM emails u WHERE u.thread_ref = e.thread_ref AND NOT u.read)';

/** What is unread, or read, as conditions that take no parameter: a thread is read once every email of it is. */
export const readConditions = (unread?: boolean): string[] => (unread === undefined ? [] : [unread ? UNREAD : `NOT ${UNREAD}`]);

/** Whose turn it is in the thread of an email, as conditions that take no parameter: who wrote last, somebody else or us; whether we are writing. */
export function turnConditions({ lastWord, drafting }: WhoseTurn): string[] {
  const said = lastWord ? [`${SIDES.lastIsOurs} IS ${lastWord === 'ours' ? '' : 'NOT '}TRUE`] : [];
  return drafting === undefined ? said : [...said, drafting ? DRAFTING : `${DRAFTING} IS NOT TRUE`];
}

/** The conditions of a box, or of every box, then of what is searched in it, their parameters numbered from $3; then whose turn it is, when that is asked. */
export function boxConditions({ box, search }: Pick<View, 'box' | 'search'>, turn: WhoseTurn = {}): Conditions {
  const own: Conditions = box === 'all' ? { sql: [], params: [] } : { sql: ['t.status = $3'], params: [boxOf(box)] };
  return both(both(own, searchConditions(search ?? '', 3 + own.params.length)), { sql: turnConditions(turn), params: [] });
}
