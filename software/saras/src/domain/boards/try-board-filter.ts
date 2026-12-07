// TryBoardFilter — observation: what a filter would show this member, before any board keeps it:
// how many emails, and the most recent ones. Nothing is kept.
import type { BoardFilter, FilterTried } from '../../../shared/board.ts';
import { conditionsOf, filterKept } from '../computations/boards.ts';
import { operation } from '../operation.ts';
import { countMeeting, emailSummaries } from '../emails/state/email-summaries.ts';
import type { Actor } from '../world.ts';

/** How many of the most recent matches are told when a filter is tried. */
const SHOWN_WHEN_TRIED = 5;

export const tryBoardFilter = operation({
  name: 'TryBoardFilter',
  call: async ({ db }, actor: Actor, given: BoardFilter): Promise<FilterTried> => {
    const conditions = conditionsOf(filterKept(given), 3);
    const emails = await emailSummaries(db, actor, conditions);
    return { count: await countMeeting(db, actor, conditions), emails: emails.slice(0, SHOWN_WHEN_TRIED) };
  },
});
