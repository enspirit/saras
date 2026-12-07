// ListInvitations — observation: the pending invitations of an organisation, for its
// administrators: most recent first; an expired one says so until it is revoked.
import type { Invitation } from '../../../shared/member.ts';
import { operation } from '../operation.ts';
import type { Actor } from '../world.ts';

type Kept = Omit<Invitation, 'expiresAt'> & { expiresAt: Date };

export const listInvitations = operation({
  name: 'ListInvitations',
  call: async ({ db }, { organization }: Actor): Promise<Invitation[]> => {
    const invitations = await db.query<Kept>(`SELECT id, email, role, expires_at AS "expiresAt", expires_at <= now() AS expired FROM invitations WHERE org_id = $1 ORDER BY id DESC`, [organization.id]);
    return invitations.map((invitation) => ({ ...invitation, expiresAt: invitation.expiresAt.toISOString() }));
  },
});
