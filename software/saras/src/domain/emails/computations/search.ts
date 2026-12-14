// Pure: what a member searches in a list of emails, as conditions on the emails table. Each word
// must be found somewhere among who sent the email, its subject and its text, in any case.
import type { LastWord } from '../../../../shared/board.ts';
import type { View } from '../../../../shared/email.ts';
import { both, containing } from './conditions.ts';
import type { Conditions } from './conditions.ts';
import { boxOf } from './boxes.ts';
import { SIDES } from './sides.ts';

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

/** Who wrote last in the thread of an email, as a condition that takes no parameter: somebody else, or us. */
export const lastWordCondition = (lastWord: LastWord): string => `${SIDES.lastIsOurs} IS ${lastWord === 'ours' ? '' : 'NOT '}TRUE`;

/** The conditions of a box, or of every box, then of what is searched in it, their parameters numbered from $3; then who wrote last, when that is asked. */
export function boxConditions({ box, search }: Pick<View, 'box' | 'search'>, lastWord?: LastWord): Conditions {
  const own: Conditions = box === 'all' ? { sql: [], params: [] } : { sql: ['t.status = $3'], params: [boxOf(box)] };
  return both(both(own, searchConditions(search ?? '', 3 + own.params.length)), { sql: lastWord ? [lastWordCondition(lastWord)] : [], params: [] });
}
