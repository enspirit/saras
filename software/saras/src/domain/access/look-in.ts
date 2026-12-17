// LookIn — a member looks at saras, in the organisation their browser acts in: what is kept is that
// they look now, and what they are told is when their last visit ended, which every board highlights
// from and the menu counts from. Saying they have seen everything ends it now (decision 0106).
import type { LookAsked, LookedIn } from '../../../shared/member.ts';
import { looked } from './computations/looks.ts';
import { operation } from '../operation.ts';
import { keepLook, lookOf } from './state/members.ts';
import type { Actor } from '../world.ts';

export const lookIn = operation({
  name: 'LookIn',
  call: async ({ db }, { member, membership }: Actor, { seen }: LookAsked = {}): Promise<LookedIn> => {
    const look = looked(await lookOf(db, member.id, membership.org_id, true), new Date(), seen);
    await keepLook(db, member.id, membership.org_id, look);
    return { since: look.since };
  },
});
