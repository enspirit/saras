// State: what the figures of the installation are computed from, for its operators. An
// administrator is read with the address they sign in with; no other member's address is read,
// and nothing of a mail.
import type { Sql } from '../../../tooling/db.ts';
import type { MembershipRead, OrganizationRead } from '../computations/dashboard.ts';

export const organizationsRead = (db: Sql): Promise<OrganizationRead[]> =>
  db.query<OrganizationRead>(
    `SELECT o.id, o.name, o.created_at AS "createdAt", o.automation AS writing, o.openrouter_key_enc IS NOT NULL AS "hasKey",
            (SELECT count(*)::int FROM accounts a WHERE a.org_id = o.id AND a.shared) AS "sharedMailboxes",
            (SELECT count(*)::int FROM accounts a WHERE a.org_id = o.id AND NOT a.shared) AS "personalMailboxes",
            (SELECT count(*)::int FROM prompts p WHERE p.org_id = o.id) AS prompts,
            (SELECT count(*)::int FROM prompts p WHERE p.org_id = o.id AND btrim(p.system_prompt) <> '') AS "promptsWithAdvice",
            (SELECT count(*)::int FROM replies r JOIN emails e ON e.id = COALESCE(r.email_id, r.begun_email_id) JOIN accounts a ON a.id = e.account_id WHERE a.org_id = o.id AND r.mode = 'sent') AS "repliesSent"
     FROM organizations o ORDER BY o.id`,
  );

export const membershipsRead = (db: Sql): Promise<MembershipRead[]> =>
  db.query<MembershipRead>(
    `SELECT m.org_id AS "organizationId", o.name AS organization, u.id AS "userId", u.name, u.email, m.role, m.created_at AS "joinedAt", m.seen_at AS "seenAt"
     FROM memberships m JOIN users u ON u.id = m.user_id JOIN organizations o ON o.id = m.org_id ORDER BY o.id, u.id`,
  );

/** When each account of the installation was made. */
export const accountsMadeAt = async (db: Sql): Promise<Date[]> => (await db.query<{ createdAt: Date }>(`SELECT created_at AS "createdAt" FROM users`)).map((account) => account.createdAt);
