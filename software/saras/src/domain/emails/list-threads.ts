// ListThreads — observation: the 200 most recent threads of a box (or of every box) a member may
// see, as searched, and of those who wrote last in when that is asked, each shown by its newest
// email, with how many threads each box holds.
import type { LastWord } from '../../../shared/board.ts';
import type { ThreadsOfBox } from '../../../shared/email.ts';
import { countsPerBox } from './computations/boxes.ts';
import { boxConditions } from './computations/search.ts';
import { viewGiven } from './computations/selection.ts';
import { operation } from '../operation.ts';
import { threadCountsPerStatus, threadSummaries } from './state/threads.ts';
import type { Actor } from '../world.ts';

export const listThreads = operation({
  name: 'ListThreads',
  call: async ({ db }, actor: Actor, box: unknown, search: unknown, lastWord?: LastWord): Promise<ThreadsOfBox> => ({
    threads: await threadSummaries(db, actor, boxConditions(viewGiven({ box, search }), lastWord)),
    counts: countsPerBox(await threadCountsPerStatus(db, actor)),
  }),
});
