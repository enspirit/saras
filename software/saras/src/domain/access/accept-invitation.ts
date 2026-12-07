// AcceptInvitation — an invited person who has no account chooses a password and joins the
// organisation. Who has one joins with it: JoinOrganization.
//
//   DomPre   a pending, unexpired invitation
//   DomPost  a member with the invitation's address and role, signed in; the invitation is gone
//   ReqPre   the origin is not locked out
//            the link opens a pending invitation
//            the password has ten characters or more
//            nobody took the address meanwhile
import { clipped, languageGiven } from '../computations/given.ts';
import { operation } from '../operation.ts';
import { Refusal } from '../refusal.ts';
import { forgetInvitation, pendingInvitation } from '../state/invitations.ts';
import { admit } from './admit.ts';
import type { Admission } from './admit.ts';
import { withGuessingBrake } from './guessing-brake.ts';
import { openAccount } from './open-account.ts';

export const acceptInvitation = operation({
  name: 'AcceptInvitation',
  call: (world, origin: string, given: { token?: unknown; password?: unknown; name?: unknown; language?: unknown }): Promise<Admission> =>
    withGuessingBrake(world, origin, async () => {
      const invitation = await pendingInvitation(world.db, given.token);
      if (!invitation) throw new Refusal('notFound', 'invitation.invalid');
      const memberId = await openAccount(world.db, { organizationId: invitation.org_id, address: invitation.email, password: given.password, role: invitation.role, language: languageGiven(given.language), name: clipped(given.name, 120) });
      await forgetInvitation(world.db, invitation.id);
      return admit(world, memberId);
    }),
});
