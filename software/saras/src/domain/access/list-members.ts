// ListMembers — observation: the members of an organisation, for its administrators: each with
// how many personal mailboxes they connected, and whether they have a second factor.
import type { Member } from '../../../shared/member.ts';
import { operation } from '../operation.ts';
import type { Actor } from '../world.ts';

type Kept = Omit<Member, 'createdAt'> & { createdAt: Date };

export const listMembers = operation({
  name: 'ListMembers',
  call: async ({ db }, { organization }: Actor): Promise<Member[]> => {
    const members = await db.query<Kept>(
      `SELECT u.id, u.email, u.name, m.role, m.created_at AS "createdAt", (SELECT count(*)::int FROM accounts a WHERE a.user_id = u.id AND NOT a.shared) AS mailboxes,
              u.totp_secret_enc IS NOT NULL AS "secondFactor"
       FROM users u JOIN memberships m ON m.user_id = u.id WHERE m.org_id = $1 ORDER BY u.id`,
      [organization.id],
    );
    return members.map((member) => ({ ...member, createdAt: member.createdAt.toISOString() }));
  },
});
