// ListThreads — observation: the 200 most recent threads of a box (or of every box) a member may
// see, as searched, and of those whose turn it is when that is asked, each shown by its newest
// email, with how many threads each box holds, and how many of the box searched hold a reply
// waiting; since a moment, what changed in each, and how many changed in each box. All of it is
// read in one statement, as the process is (state/process.ts).
import type { WhoseTurn } from '../../../shared/board.ts';
import type { ThreadsOfBox } from '../../../shared/email.ts';
import { boxConditions } from './computations/search.ts';
import { viewGiven } from './computations/selection.ts';
import { operation } from '../operation.ts';
import { processRead } from './state/process.ts';
import type { Actor } from '../world.ts';

/** How many of the most recent threads are told. */
const SHOWN = 200;

export const listThreads = operation({
  name: 'ListThreads',
  call: async ({ db }, actor: Actor, box: unknown, search: unknown, turn: WhoseTurn = {}, since?: Date): Promise<ThreadsOfBox> => {
    const view = viewGiven({ box, search });
    // Whose turn it is takes no parameter: the threads where a reply waits share those of the threads asked.
    const shown = boxConditions(view, turn);
    const read = await processRead(db, actor, { shown, drafting: boxConditions(view, { drafting: true }).sql, since, ofMenu: since, most: SHOWN, of: 'all' });
    return { threads: read.threads, counts: read.standing, drafts: read.drafts, ...(read.moved ? { changed: read.moved } : {}) };
  },
});
