// ListThreads — observation: the 200 most recent threads of a box (or of every box) a member may
// see, as searched, and of those whose turn it is when that is asked, each shown by its newest
// email, with how many threads each box holds; since a moment, what changed in each, and how many
// changed in each box.
import type { WhoseTurn } from '../../../shared/board.ts';
import type { ThreadsOfBox } from '../../../shared/email.ts';
import { countsPerBox } from './computations/boxes.ts';
import { boxConditions } from './computations/search.ts';
import { viewGiven } from './computations/selection.ts';
import { operation } from '../operation.ts';
import { threadCountsPerStatus, threadSummaries } from './state/threads.ts';
import { changedPerStep, withChanges } from './state/changes.ts';
import type { Actor } from '../world.ts';

export const listThreads = operation({
  name: 'ListThreads',
  call: async ({ db }, actor: Actor, box: unknown, search: unknown, turn: WhoseTurn = {}, since?: Date): Promise<ThreadsOfBox> => {
    const read = await withChanges(db, actor, {
      threads: await threadSummaries(db, actor, boxConditions(viewGiven({ box, search }), turn)),
      counts: countsPerBox(await threadCountsPerStatus(db, actor)),
    }, since);
    return since ? { ...read, changed: await changedPerStep(db, actor, since) } : read;
  },
});
