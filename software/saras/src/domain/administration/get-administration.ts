// GetAdministration — observation: the figures of the whole installation, for its operators: its organisations, the
// administrators of each, and the headline figures. An administrator is read with the address
// they sign in with; no other member's address is read, and nothing of a mail.
import type { Administration } from '../../../shared/administration.ts';
import type { Sql } from '../../tooling/db.ts';
import { administrationOf } from '../computations/dashboard.ts';
import type { MembershipRead, OrganizationRead } from '../computations/dashboard.ts';
import { operation } from '../operation.ts';

const organizationsRead = (db: Sql): Promise<OrganizationRead[]> =>
  db.query<OrganizationRead>(
    `SELECT o.id, o.name, o.created_at AS "createdAt", o.automation AS writing, o.openrouter_key_enc IS NOT NULL AS "hasKey",
            (SELECT count(*)::int FROM accounts a WHERE a.org_id = o.id AND a.shared) AS "sharedMailboxes",
            (SELECT count(*)::int FROM accounts a WHERE a.org_id = o.id AND NOT a.shared) AS "personalMailboxes",
            (SELECT count(*)::int FROM replies r JOIN emails e ON e.id = r.email_id JOIN accounts a ON a.id = e.account_id WHERE a.org_id = o.id AND r.mode = 'sent') AS "repliesSent"
     FROM organizations o ORDER BY o.id`,
  );

const membershipsRead = (db: Sql): Promise<MembershipRead[]> =>
  db.query<MembershipRead>(
    `SELECT m.org_id AS "organizationId", o.name AS organization, u.id AS "userId", u.name, u.email, m.role, m.created_at AS "joinedAt", m.acted_at AS "actedAt"
     FROM memberships m JOIN users u ON u.id = m.user_id JOIN organizations o ON o.id = m.org_id ORDER BY o.id, u.id`,
  );

/** The administration page's figures, as of `now`. */
export const getAdministration = operation({
  name: 'GetAdministration',
  call: async ({ db }, now: Date): Promise<Administration> => {
    const organizations = await organizationsRead(db);
    const memberships = await membershipsRead(db);
    const accounts = await db.query<{ createdAt: Date }>(`SELECT created_at AS "createdAt" FROM users`);
    return administrationOf(now, { organizations, memberships, accounts: accounts.map((account) => account.createdAt) });
  },
});
