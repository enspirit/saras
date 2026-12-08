// InviteMember — an administrator creates a link that lets one person join the organisation,
// whether or not they have an account in another.
import type { NewInvitation } from '../../../shared/member.ts';
import { randomToken } from '../../tooling/crypto.ts';
import { isAdministrator, isAnAddress, isNotAMemberYet, roleInvitedAs } from './computations/access.ts';
import { addressGiven } from '../given.ts';
import { operation } from '../operation.ts';
import { accepted } from '../refusal.ts';
import { keepInvitation } from './state/invitations.ts';
import { isAMember } from './state/members.ts';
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
