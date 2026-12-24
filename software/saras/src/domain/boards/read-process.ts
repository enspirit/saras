// ReadProcess — observation: the process as a member filters it: for each step of the workflow, how
// many threads stand in it that hold an email the filter keeps, and the 100 most recent of them; how
// many, whose turn it is aside, hold a reply waiting; since a moment, what changed in each, and how
// many of each step changed; searched, only those with an email that holds every word. And what the
// menu says of each step, unfiltered: how many threads stand in it, and how many changed, since a
// moment of its own when one is given: a board a member kept and the process each have theirs.
// All of it is read in one statement (emails/state/process.ts).
import type { BoardFilter } from '../../../shared/board.ts';
import type { ThreadsOfBox } from '../../../shared/email.ts';
import { conditionsOf, filterKept } from './computations/boards.ts';
import { operation } from '../operation.ts';
import { processRead } from '../emails/state/process.ts';
import type { ProcessAsked } from '../emails/state/process.ts';
import { both } from '../emails/computations/conditions.ts';
import { searchConditions, searchGiven } from '../emails/computations/search.ts';
import type { Actor } from '../world.ts';

/** The filter of the threads where a reply waits, whose turn it is aside. */
const withDrafts = ({ lastWord: _, drafting: __, ...others }: BoardFilter): BoardFilter => ({ ...others, drafting: true });

/** How many of the most recent threads of a step are told. */
const SHOWN_PER_STEP = 100;

/**
 * What is asked of the process: the conditions of the filter and of the search, from $3; and the same of the threads where a reply waits.
 * Whose turn it is, and what is read, take no parameter, so the two share theirs.
 */
function asked(filter: BoardFilter, search: unknown, since?: Date, ofMenu?: Date): ProcessAsked {
  const own = conditionsOf(filter, 3);
  const searched = searchConditions(searchGiven(search), 3 + own.params.length);
  return { shown: both(own, searched), drafting: [...conditionsOf(withDrafts(filter), 3).sql, ...searched.sql], since, ofMenu, most: SHOWN_PER_STEP, of: 'each step' };
}

export const readProcess = operation({
  name: 'ReadProcess',
  call: async (world, actor: Actor, given: BoardFilter, since?: Date, search = '', ofMenu: Date | undefined = since): Promise<ThreadsOfBox> => {
    const read = await processRead(world.db, actor, asked(filterKept(given), search, since, ofMenu));
    const menu = { counts: read.standing, ...(read.moved ? { changed: read.moved } : {}) };
    return { threads: read.threads, counts: read.asked, drafts: read.drafts, ...(read.changed ? { changed: read.changed } : {}), steps: menu };
  },
});
