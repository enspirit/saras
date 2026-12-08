// ResetSecondFactor — an administrator takes a member's second factor away, for one who lost
// their authenticator app and their recovery codes.
//
// A sign-in of theirs that waited for the code goes with it: it was begun for a second factor
// they no longer have, and nothing could be given to it.
import { isAdministrator, mayResetAccessOf } from './computations/access.ts';
import { operation } from '../operation.ts';
import { accepted } from '../refusal.ts';
import { memberOf, membershipsOf } from './state/members.ts';
import { endSignInsOf, forgetSecondFactor } from './state/second-factor.ts';
import { closeSessionsOf } from './state/sessions.ts';
import type { Actor } from '../world.ts';

export const resetSecondFactor = operation({
  name: 'ResetSecondFactor',
  call: async ({ db }, actor: Actor, memberId: unknown): Promise<void> => {
    accepted(isAdministrator(actor));
    const member = await memberOf(db, actor.organization.id, memberId);
    accepted(mayResetAccessOf((await membershipsOf(db, member.id)).length));
    await forgetSecondFactor(db, member.id);
    await endSignInsOf(db, member.id);
    await closeSessionsOf(db, member.id);
  },
});
