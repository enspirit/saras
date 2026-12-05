// JoinOrganization — an invited person who has an account joins the organisation with it:
// they choose no password, and are a member of one organisation more.
//
//   DomPre   a pending, unexpired invitation
//   DomPost  the person is a member of the organisation, with the invitation's role; the
//            invitation is gone
//   ReqPre   the origin is not locked out
//            the link opens a pending invitation
//            the invitation is to the address the person signs in with
//   ReqPost  their session acts in the organisation joined
//            who they are in their other organisations, they still are
//            a link that opens nothing counts as a wrong guess
import { isInvited } from '../computations/access.ts';
import { Refusal, accepted } from '../refusal.ts';
import { forgetInvitation, pendingInvitation } from '../state/invitations.ts';
import { addMembership } from '../state/members.ts';
import { actIn } from '../state/sessions.ts';
import type { Actor, World } from '../world.ts';
import { withGuessingBrake } from './guessing-brake.ts';

export function joinOrganization(world: World, origin: string, { member }: Actor, sessionId: string, token: unknown): Promise<void> {
  return withGuessingBrake(world, origin, async () => {
    const invitation = await pendingInvitation(world.db, token);
    if (!invitation) throw new Refusal('notFound', 'invitation.invalid');
    accepted(isInvited(invitation.email, member.email));
    await world.db.transaction(async (tx) => {
      await addMembership(tx, member.id, invitation.org_id, invitation.role);
      await forgetInvitation(tx, invitation.id);
      await actIn(tx, sessionId, member.id, invitation.org_id);
    });
  });
}
