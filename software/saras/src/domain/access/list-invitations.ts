// ListInvitations — observation: the pending invitations of an organisation, for its
// administrators: most recent first; an expired one says so until it is revoked.
import type { Invitation } from '../../../shared/member.ts';
import { operation } from '../operation.ts';
import { invitationsListed } from '../state/invitations.ts';
import type { Actor } from '../world.ts';

export const listInvitations = operation({
  name: 'ListInvitations',
  call: async ({ db }, { organization }: Actor): Promise<Invitation[]> =>
    (await invitationsListed(db, organization.id)).map((invitation) => ({ ...invitation, expiresAt: invitation.expiresAt.toISOString() })),
});
