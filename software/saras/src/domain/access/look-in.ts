// LookIn — a member looks at a place of saras in the organisation their browser acts in, the process
// or a board they kept: what is kept is that they look at it now, and what they are told is when
// their last visit to it ended, and when the one to the process did, which the menu counts its
// steps from. Saying they have seen everything ends it now (decision 0086).
import type { LookAsked, LookedIn } from '../../../shared/member.ts';
import { PROCESS, lookAt, looked, momentOf, placeOf, withLook } from './computations/looks.ts';
import { operation } from '../operation.ts';
import { keepLooks, looksOf } from './state/members.ts';
import type { Actor } from '../world.ts';

export const lookIn = operation({
  name: 'LookIn',
  call: async ({ db }, { member, membership }: Actor, { board, seen }: LookAsked = {}): Promise<LookedIn> => {
    const [before, now] = [await looksOf(db, member.id, membership.org_id, true), new Date()];
    const look = looked(lookAt(before, placeOf(board)), now, seen);
    const looks = withLook(before, placeOf(board), look);
    await keepLooks(db, member.id, membership.org_id, looks);
    // At the process the two are one: what was just looked at is told as it is, not as were it looked at again.
    return { since: look.since, process: placeOf(board) === PROCESS ? look.since : momentOf(looks, PROCESS, now) };
  },
});
