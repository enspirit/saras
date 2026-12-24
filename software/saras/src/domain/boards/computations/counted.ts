// Pure: what the menu counts of each board, with the threads alone and no email read (decision 0116): how many threads it shows,
// and since a moment how many of them something came into. A board that filters on whose turn it is, or on what is read, is not counted: who wrote
// last, a reply being drafted and an email unread are facts of the emails, and the menu says no number for it rather than read them.
import type { BoardFilter } from '../../../../shared/board.ts';
import type { Conditions } from '../../emails/computations/conditions.ts';
import { threadConditionsOf } from './boards.ts';

/** Whether the menu counts the threads of a board: when its filter says only what a thread is. */
export const countable = ({ lastWord, drafting, unread }: BoardFilter): boolean => lastWord === undefined && drafting === undefined && unread === undefined;

/** Where the counts of one board are among those asked: its threads, and those that changed; neither, for a board not counted. */
export interface Counted {
  count?: number;
  changed?: number;
}

/** What is asked to count every board in one statement, the parameters numbered one count after the other from `first`, and where each board finds its own. */
export function menuCountsOf(filters: BoardFilter[], moments: (Date | undefined)[], first: number): { asked: Conditions[]; each: Counted[] } {
  const asked: Conditions[] = [];
  let next = first;
  const ask = (conditions: Conditions): number => {
    asked.push(conditions);
    next += conditions.params.length;
    return asked.length - 1;
  };
  const each = filters.map((filter, index): Counted => {
    if (!countable(filter)) return {};
    const count = ask(threadConditionsOf(filter, next));
    const since = moments[index];
    if (!since) return { count };
    const shown = threadConditionsOf(filter, next);
    return { count, changed: ask({ sql: [...shown.sql, `t.came_at > $${next + shown.params.length}`], params: [...shown.params, since] }) };
  });
  return { asked, each };
}
