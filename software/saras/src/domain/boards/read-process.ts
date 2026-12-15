// ReadProcess — observation: the process as a member filters it: for each step of the workflow, how
// many threads stand in it that hold an email the filter keeps, and the 100 most recent of them; how
// many, whose turn it is aside, hold a reply waiting; since a moment, what changed in each, and how
// many of each step changed; searched, only those with an email that holds every word. And what the
// menu says of each step, unfiltered: how many threads stand in it, and how many changed, since a
// moment of its own when one is given: a board a member kept and the process each have theirs.
import type { BoardFilter } from '../../../shared/board.ts';
import type { Box, ThreadsOfBox } from '../../../shared/email.ts';
import { STEP_KEYS } from '../../../shared/workflow.ts';
import type { Sql } from '../../tooling/db.ts';
import type { StepKey } from '../../../shared/workflow.ts';
import { conditionsInStep, filterKept } from './computations/boards.ts';
import { operation } from '../operation.ts';
import { countThreadsMeeting, threadCountsPerStatus, threadSummaries } from '../emails/state/threads.ts';
import { changedPerStep, withChanges } from '../emails/state/changes.ts';
import { countsPerBox } from '../emails/computations/boxes.ts';
import { andChangedSince } from '../emails/computations/since.ts';
import { both } from '../emails/computations/conditions.ts';
import type { Conditions } from '../emails/computations/conditions.ts';
import { searchConditions, searchGiven } from '../emails/computations/search.ts';
import type { Actor } from '../world.ts';

/** The conditions a thread of a step meets, as filtered and searched, numbered from `first`. */
function inStep(filter: BoardFilter, step: StepKey, search: unknown, first: number): Conditions {
  const own = conditionsInStep(filter, step, first);
  return both(own, searchConditions(searchGiven(search), first + own.params.length));
}

/** The filter of the threads where a reply waits, whose turn it is aside. */
const withDrafts = ({ lastWord: _, drafting: __, ...others }: BoardFilter): BoardFilter => ({ ...others, drafting: true });

/** How many of the most recent threads of a step are told. */
const SHOWN_PER_STEP = 100;

/** The conditions counted of a step, numbered from `first`: its threads as filtered, those where a reply waits, and, since a moment, those that changed. */
function countedIn(filter: BoardFilter, step: StepKey, search: unknown, since: Date | undefined, first: number): Conditions[] {
  const conditions = inStep(filter, step, search, first);
  const drafts = inStep(withDrafts(filter), step, search, first + conditions.params.length);
  if (!since) return [conditions, drafts];
  const next = first + conditions.params.length + drafts.params.length;
  return [conditions, drafts, andChangedSince(inStep(filter, step, search, next), since, next)];
}

/** The conditions counted of every step, in one statement: their parameters numbered one set after the other, from $3. */
function countedInEachStep(filter: BoardFilter, search: unknown, since?: Date): Conditions[][] {
  let next = 3;
  return STEP_KEYS.map((step) => {
    const sets = countedIn(filter, step, search, since, next);
    next += sets.reduce((n, { params }) => n + params.length, 0);
    return sets;
  });
}

/** What the process says of each step, counted in one statement; then the most recent threads of each step that holds any. */
async function readSteps({ db }: { db: Sql }, actor: Actor, filter: BoardFilter, search: unknown, since?: Date): Promise<ThreadsOfBox> {
  const sets = countedInEachStep(filter, search, since);
  const counted = await countThreadsMeeting(db, actor, sets.flat());
  const read: ThreadsOfBox = { threads: [], counts: {} as Record<Box, number>, drafts: 0, ...(since ? { changed: {} as Record<Box, number> } : {}) };
  const each = sets[0]?.length ?? 0;
  STEP_KEYS.forEach((step, index) => {
    const [count = 0, drafts = 0, changed = 0] = counted.slice(index * each, (index + 1) * each);
    [read.counts[step], read.drafts] = [count, read.drafts + drafts];
    if (read.changed) read.changed[step] = changed;
  });
  for (const step of STEP_KEYS) if (read.counts[step]) read.threads.push(...(await threadSummaries(db, actor, inStep(filter, step, search, 3), SHOWN_PER_STEP)));
  return read;
}

/** What the menu says of each step, whatever is filtered or searched: how many threads stand in it, and since a moment how many changed. */
async function stepsOfMenu(db: Sql, actor: Actor, since?: Date): Promise<NonNullable<ThreadsOfBox['steps']>> {
  const counts = countsPerBox(await threadCountsPerStatus(db, actor));
  return since ? { counts, changed: await changedPerStep(db, actor, since) } : { counts };
}

export const readProcess = operation({
  name: 'ReadProcess',
  call: async (world, actor: Actor, given: BoardFilter, since?: Date, search = '', ofMenu: Date | undefined = since): Promise<ThreadsOfBox> => ({
    ...(await withChanges(world.db, actor, await readSteps(world, actor, filterKept(given), search, since), since)),
    steps: await stepsOfMenu(world.db, actor, ofMenu),
  }),
});
