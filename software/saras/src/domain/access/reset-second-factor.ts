// ResetSecondFactor — an administrator takes a member's second factor away, for one who lost
// their authenticator app and their recovery codes.
//
//   DomPre   a member of the organisation
//   DomPost  the member has no second factor, nor recovery codes; their sessions are closed
//   ReqPre   the member who asks is an administrator
//            the member is one of no other organisation: a second factor is the person's, wherever they use it
//   ReqPost  where a second factor is required, the member sets a new one up at their next sign-in
import { isAdministrator, mayResetAccessOf } from '../computations/access.ts';
import { operation } from '../operation.ts';
import { accepted } from '../refusal.ts';
import { memberOf, membershipsOf } from '../state/members.ts';
import { forgetSecondFactor } from '../state/second-factor.ts';
import { closeSessionsOf } from '../state/sessions.ts';
import type { Actor } from '../world.ts';

export const resetSecondFactor = operation({
  name: 'ResetSecondFactor',
  call: async ({ db }, actor: Actor, memberId: unknown): Promise<void> => {
    accepted(isAdministrator(actor));
    const member = await memberOf(db, actor.organization.id, memberId);
    accepted(mayResetAccessOf((await membershipsOf(db, member.id)).length));
    await forgetSecondFactor(db, member.id);
    await closeSessionsOf(db, member.id);
  },
});
