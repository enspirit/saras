// CheckInvitation — observation: a visitor opens an invitation link and is told what it is for.
//
//   DomPre   (none)
//   DomPost  the address and the organisation of the invitation are told, and whether the
//            address has an account: who has one joins with it (JoinOrganization), who has
//            none chooses a password (AcceptInvitation)
//   ReqPre   the origin is not locked out
//            the link opens a pending invitation
//   ReqPost  a link that opens nothing counts as a wrong guess
import type { InvitationOpened } from '../../../shared/member.ts';
import { operation } from '../operation.ts';
import { Refusal } from '../refusal.ts';
import { pendingInvitation } from '../state/invitations.ts';
import { addressIsTaken, organizationById } from '../state/members.ts';
import { withGuessingBrake } from './guessing-brake.ts';

export const checkInvitation = operation({
  name: 'CheckInvitation',
  call: (world, origin: string, token: unknown): Promise<InvitationOpened> =>
    withGuessingBrake(world, origin, async () => {
      const invitation = await pendingInvitation(world.db, token);
      if (!invitation) throw new Refusal('notFound', 'invitation.invalid');
      return { email: invitation.email, organization: (await organizationById(world.db, invitation.org_id)).name, known: await addressIsTaken(world.db, invitation.email) };
    }),
});
