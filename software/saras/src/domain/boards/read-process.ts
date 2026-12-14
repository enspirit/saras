// ReadProcess — observation: the process as a member filters it: for each step of the workflow, how
// many threads stand in it that hold an email the filter keeps, and the 100 most recent of them;
// since a moment, what changed in each, and how many of each step changed; searched, only those with an
// email that holds every word.
import type { BoardFilter } from '../../../shared/board.ts';
import type { Box, ThreadsOfBox } from '../../../shared/email.ts';
import { STEP_KEYS } from '../../../shared/workflow.ts';
import { conditionsInStep, filterKept } from './computations/boards.ts';
import { operation } from '../operation.ts';
import { countThreadsMeeting, threadSummaries } from '../emails/state/threads.ts';
import { withChanges } from '../emails/state/changes.ts';
import { andChangedSince } from '../emails/computations/since.ts';
import { both } from '../emails/computations/conditions.ts';
import { searchConditions, searchGiven } from '../emails/computations/search.ts';
import type { Actor } from '../world.ts';

/** How many of the most recent threads of a step are told. */
const SHOWN_PER_STEP = 100;

export const readProcess = operation({
  name: 'ReadProcess',
  call: async ({ db }, actor: Actor, given: BoardFilter, since?: Date, search = ''): Promise<ThreadsOfBox> => {
    const filter = filterKept(given);
    const read: ThreadsOfBox = { threads: [], counts: {} as Record<Box, number>, ...(since ? { changed: {} as Record<Box, number> } : {}) };
    for (const step of STEP_KEYS) {
      const own = conditionsInStep(filter, step, 3);
      const conditions = both(own, searchConditions(searchGiven(search), 3 + own.params.length));
      read.counts[step] = (await countThreadsMeeting(db, actor, [conditions]))[0] ?? 0;
      if (read.changed && since) read.changed[step] = (await countThreadsMeeting(db, actor, [andChangedSince(conditions, since)]))[0] ?? 0;
      read.threads.push(...(await threadSummaries(db, actor, conditions, SHOWN_PER_STEP)));
    }
    return withChanges(db, actor, read, since);
  },
});
