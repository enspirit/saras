// RevokeInvitation — an administrator withdraws an invitation before it is accepted.
import { isAdministrator } from './computations/access.ts';
import { operation } from '../operation.ts';
import { accepted } from '../refusal.ts';
import { forgetInvitationOf } from './state/invitations.ts';
import type { Actor } from '../world.ts';

export const revokeInvitation = operation({
  name: 'RevokeInvitation',
  call: async ({ db }, actor: Actor, invitationId: unknown): Promise<void> => {
    accepted(isAdministrator(actor));
    await forgetInvitationOf(db, actor.organization.id, invitationId);
  },
});
