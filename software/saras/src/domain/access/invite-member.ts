// InviteMember — an administrator creates a link that lets one person join the organisation,
// whether or not they have an account in another.
//
//   DomPre   (none: an earlier invitation to the same address is replaced)
//   DomPost  a pending invitation for this address, with a role and an expiry
//   ReqPre   the member is an administrator
//            the address is one
//            no member of the organisation has this address
//   ReqPost  the link is told once, here: only the hash of its token is kept
//            saras has no mailbox of its own, so the administrator passes the link on
//            whether the address has an account elsewhere is not told: the answer is the same
import type { NewInvitation } from '../../../shared/member.ts';
import { randomToken } from '../../tooling/crypto.ts';
import { isAdministrator, isAnAddress, isNotAMemberYet, roleInvitedAs } from '../computations/access.ts';
import { addressGiven } from '../computations/given.ts';
import { operation } from '../operation.ts';
import { accepted } from '../refusal.ts';
import { keepInvitation } from '../state/invitations.ts';
import { isAMember } from '../state/members.ts';
import type { Actor } from '../world.ts';

export const inviteMember = operation({
  name: 'InviteMember',
  call: async ({ db, config }, actor: Actor, given: { email?: unknown; role?: unknown }): Promise<NewInvitation> => {
    accepted(isAdministrator(actor));
    const address = addressGiven(given.email);
    accepted(isAnAddress(address));
    accepted(isNotAMemberYet(await isAMember(db, actor.organization.id, address)));
    const token = randomToken();
    const id = await keepInvitation(db, { organizationId: actor.organization.id, address, role: roleInvitedAs(given.role), token, invitedBy: actor.member.id, days: config.invitationDays });
    return { id, email: address, link: `${config.baseUrl}/#/invitation/${token}`, validDays: config.invitationDays };
  },
});
