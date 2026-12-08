// JoinOrganization — an invited person who has an account joins the organisation with it:
// they choose no password, and are a member of one organisation more.
import { isInvited } from './computations/access.ts';
import { operation } from '../operation.ts';
import { Refusal, accepted } from '../refusal.ts';
import { forgetInvitation, pendingInvitation } from './state/invitations.ts';
import { addMembership } from './state/members.ts';
import { actIn } from './state/sessions.ts';
import type { Actor } from '../world.ts';
import { withGuessingBrake } from './guessing-brake.ts';

export const joinOrganization = operation({
  name: 'JoinOrganization',
  call: (world, origin: string, { member }: Actor, sessionId: string, token: unknown): Promise<void> =>
    withGuessingBrake(world, origin, async () => {
      const invitation = await pendingInvitation(world.db, token);
      if (!invitation) throw new Refusal('notFound', 'invitation.invalid');
      accepted(isInvited(invitation.email, member.email));
      await addMembership(world.db, member.id, invitation.org_id, invitation.role);
      await forgetInvitation(world.db, invitation.id);
      await actIn(world.db, sessionId, member.id, invitation.org_id);
    }),
});
