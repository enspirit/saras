// TryBoardFilter — observation: what a filter would show this member, before any board keeps it:
// how many emails, and the most recent ones. Nothing is kept.
import type { BoardFilter, FilterTried } from '../../../shared/board.ts';
import { conditionsOf, filterKept } from '../computations/boards.ts';
import { emailSummaries } from '../emails/email-summaries.ts';
import { operation } from '../operation.ts';
import type { Actor } from '../world.ts';
import { countOf } from './board-seen-by.ts';

/** How many of the most recent matches are told when a filter is tried. */
const SHOWN_WHEN_TRIED = 5;

export const tryBoardFilter = operation({
  name: 'TryBoardFilter',
  call: async ({ db }, actor: Actor, given: BoardFilter): Promise<FilterTried> => {
    const filter = filterKept(given);
    const emails = await emailSummaries(db, actor, conditionsOf(filter, 3));
    return { count: await countOf(db, actor, filter), emails: emails.slice(0, SHOWN_WHEN_TRIED) };
  },
});
