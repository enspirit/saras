// LookIn — a member looks in on saras in the organisation their browser acts in: what is kept is
// that they are looking now, and what they are told is when they looked before.
import type { LookedIn } from '../../../shared/member.ts';
import { operation } from '../operation.ts';
import { lookIn as looking } from './state/members.ts';
import type { Actor } from '../world.ts';

export const lookIn = operation({
  name: 'LookIn',
  call: async ({ db }, { member, membership }: Actor): Promise<LookedIn> => {
    const before = await looking(db, member.id, membership.org_id);
    return { before: before?.toISOString() ?? null };
  },
});
