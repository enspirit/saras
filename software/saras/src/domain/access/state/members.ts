// State: the people, their membership of an organisation, and the organisations themselves.
//
// Who is a member of which organisation, and with which role, is said by `memberships` alone,
// and a person may have several: a person says no organisation (migration 0011).
import { defaultPrompts } from '../../prompts/ready-made-prompts.ts';
import type { Member, OrganizationOfMine } from '../../../../shared/member.ts';
import type { Sql } from '../../../tooling/db.ts';
import type { Look } from '../computations/looks.ts';
import type { MemberRow, MembershipRow, Role, UserRow } from '../../model/member.ts';
import type { OrganizationRow } from '../../model/organization.ts';
import { Refusal } from '../../refusal.ts';

export const installationIsEmpty = async (db: Sql): Promise<boolean> => !(await db.one('SELECT 1 FROM users LIMIT 1'));

export const addressIsTaken = async (db: Sql, address: string): Promise<boolean> => Boolean(await db.one('SELECT 1 FROM users WHERE email = $1', [address]));

export const memberByAddress = (db: Sql, address: string): Promise<UserRow | undefined> => db.one<UserRow>('SELECT * FROM users WHERE email = $1', [address]);

/** The member of this organisation with this number, with their role in it; refused as not found otherwise. */
export async function memberOf(db: Sql, organizationId: number, id: unknown): Promise<MemberRow> {
  const member = await db.one<MemberRow>('SELECT u.*, m.role FROM users u JOIN memberships m ON m.user_id = u.id WHERE u.id = $1 AND m.org_id = $2', [Number(id) || 0, organizationId]);
  if (!member) throw new Refusal('notFound', 'members.notFound');
  return member;
}

export const organizationById = async (db: Sql, id: number): Promise<OrganizationRow> => (await db.one<OrganizationRow>('SELECT * FROM organizations WHERE id = $1', [id]))!;

export const memberById = async (db: Sql, id: number): Promise<UserRow> => (await db.one<UserRow>('SELECT * FROM users WHERE id = $1', [id]))!;

/**
 * How many administrators an organisation has, to decide whether one may go. The organisation is held until the transaction
 * ends: who asks the same meanwhile waits, and counts after. Without it two administrators who each leave the other in
 * charge at the same moment would both be let go.
 */
export async function administratorsOf(db: Sql, organizationId: number): Promise<number> {
  await db.one('SELECT id FROM organizations WHERE id = $1 FOR UPDATE', [organizationId]);
  const counted = await db.one<{ n: number }>(`SELECT count(*)::int AS n FROM memberships WHERE role = 'admin' AND org_id = $1`, [organizationId]);
  return counted!.n;
}

export async function addOrganization(db: Sql, organization: { name: string }): Promise<number> {
  const created = await db.one<{ id: number }>('INSERT INTO organizations (name) VALUES ($1) RETURNING id', [organization.name]);
  return created!.id;
}

/** That a person is a member of an organisation, with a role; who is one already stays what they are. */
export const addMembership = async (db: Sql, memberId: number, organizationId: number, role: Role): Promise<void> =>
  void (await db.run('INSERT INTO memberships (user_id, org_id, role) VALUES ($1, $2, $3) ON CONFLICT (user_id, org_id) DO NOTHING', [memberId, organizationId, role]));

/** Whether the person who has this address is a member of this organisation. */
export const isAMember = async (db: Sql, organizationId: number, address: string): Promise<boolean> =>
  Boolean(await db.one('SELECT 1 FROM users u JOIN memberships m ON m.user_id = u.id WHERE u.email = $1 AND m.org_id = $2', [address, organizationId]));

/** A person, and their membership of the organisation they are made in: within one transaction, a person being a member of one at least. */
export async function addMember(db: Sql, member: { organizationId: number; address: string; passwordHash: string; role: Role; language: string; name: string }): Promise<number> {
  const created = await db.one<{ id: number }>('INSERT INTO users (email, password_hash, language, name) VALUES ($1, $2, $3, $4) RETURNING id', [member.address, member.passwordHash, member.language, member.name]);
  await addMembership(db, created!.id, member.organizationId, member.role);
  return created!.id;
}

/** The prompt an organisation starts with, in its creator's language. */
export async function addFirstPrompt(db: Sql, organizationId: number, memberId: number, language: string): Promise<void> {
  // prompts.user_id records who created a prompt. One only, the general case: the others
  // are ready-made prompts the administrators add when they want them.
  for (const p of defaultPrompts(language).slice(0, 1)) {
    await db.run('INSERT INTO prompts (org_id, user_id, name, description, system_prompt) VALUES ($1, $2, $3, $4, $5)', [organizationId, memberId, p.name, p.description, p.systemPrompt]);
  }
}

/** The organisations a person is a member of, the oldest of their memberships first, each with what they are there. */
export const organizationsOf = (db: Sql, memberId: number): Promise<OrganizationOfMine[]> =>
  db.query<OrganizationOfMine>('SELECT o.id, o.name, m.role FROM memberships m JOIN organizations o ON o.id = m.org_id WHERE m.user_id = $1 ORDER BY m.created_at, m.org_id', [memberId]);

/** The memberships of a person, the oldest first. */
export const membershipsOf = (db: Sql, memberId: number): Promise<MembershipRow[]> =>
  db.query<MembershipRow>('SELECT * FROM memberships WHERE user_id = $1 ORDER BY created_at, org_id', [memberId]);

const ISO = `'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'`;

/** When a member last looked in an organisation, and when their last visit there ended; held for the transaction when it is to be changed. */
export async function lookOf(db: Sql, memberId: number, organizationId: number, toChange = false): Promise<Look | undefined> {
  const row = await db.one<{ at: string | null; since: string | null }>(
    `SELECT to_char(looked_at AT TIME ZONE 'UTC', ${ISO}) AS at, to_char(visit_ended_at AT TIME ZONE 'UTC', ${ISO}) AS since FROM memberships WHERE user_id = $1 AND org_id = $2${toChange ? ' FOR UPDATE' : ''}`,
    [memberId, organizationId],
  );
  return row?.at ? { at: row.at, since: row.since } : undefined;
}

/** Keeps when a member last looked in an organisation, and when their last visit there ended. */
export const keepLook = async (db: Sql, memberId: number, organizationId: number, { at, since }: Look): Promise<void> =>
  void (await db.run('UPDATE memberships SET looked_at = $3, visit_ended_at = $4 WHERE user_id = $1 AND org_id = $2', [memberId, organizationId, at, since]));

/** The role of a member in an organisation. */
export const setRole = async (db: Sql, memberId: number, organizationId: number, role: Role): Promise<void> =>
  void (await db.run('UPDATE memberships SET role = $1 WHERE user_id = $2 AND org_id = $3', [role, memberId, organizationId]));

export const setPassword = async (db: Sql, memberId: number, passwordHash: string): Promise<void> =>
  void (await db.run('UPDATE users SET password_hash = $1 WHERE id = $2', [passwordHash, memberId]));

/** The administrator who has been one of the organisation's members the longest, this member aside. */
export async function longestStandingAdministrator(db: Sql, organizationId: number, exceptId: number): Promise<number | undefined> {
  const found = await db.one<{ id: number }>(`SELECT user_id AS id FROM memberships WHERE org_id = $1 AND role = 'admin' AND user_id <> $2 ORDER BY user_id LIMIT 1`, [organizationId, exceptId]);
  return found?.id;
}

/** In an organisation, the prompts a member created, the shared mailboxes they connected and the boards they shared pass to another member. */
export async function handOverWhatTheyMade(db: Sql, organizationId: number, fromId: number, toId: number): Promise<void> {
  await db.run('UPDATE prompts SET user_id = $1 WHERE user_id = $2 AND org_id = $3', [toId, fromId, organizationId]);
  await db.run('UPDATE accounts SET user_id = $1 WHERE user_id = $2 AND org_id = $3 AND shared', [toId, fromId, organizationId]);
  await db.run('UPDATE boards SET user_id = $1 WHERE user_id = $2 AND org_id = $3 AND shared', [toId, fromId, organizationId]);
}

/** Forgets a person; what is theirs alone (memberships, sessions, personal mailboxes and what was kept from them) goes with them. */
export async function forgetMember(db: Sql, memberId: number): Promise<void> {
  // The new emails they were writing are theirs alone. What left stays with its email, written by nobody: a reply, or a new email.
  await db.run(`DELETE FROM replies WHERE email_id IS NULL AND mode <> 'sent' AND user_id = $1`, [memberId]);
  await db.run('DELETE FROM users WHERE id = $1', [memberId]);
}

/**
 * Ends a person's membership of an organisation. What was theirs alone there goes with it:
 * their own mailboxes with what was kept from them, their own boards, the new emails they were
 * writing there and the files that waited for them, the sessions that act there. The person goes
 * too when it was their last, and is otherwise the person they were.
 */
export async function endMembership(db: Sql, memberId: number, organizationId: number): Promise<void> {
  // Of `replies`, only a new email says its organisation: those they were writing go, and what left is its email's, and stays, as a reply does.
  await db.run(`DELETE FROM replies WHERE user_id = $1 AND org_id = $2 AND mode <> 'sent'`, [memberId, organizationId]);
  for (const theirs of ['accounts', 'boards', 'sessions', 'memberships']) await db.run(`DELETE FROM ${theirs} WHERE user_id = $1 AND org_id = $2`, [memberId, organizationId]);
  if ((await membershipsOf(db, memberId)).length === 0) await forgetMember(db, memberId);
}

/** Of the members of an organisation, those who are members of no other. */
const ITS_OWN = `SELECT m.user_id FROM memberships m WHERE m.org_id = $1 AND NOT EXISTS (SELECT 1 FROM memberships o WHERE o.user_id = m.user_id AND o.org_id <> $1)`;

/**
 * Forgets an organisation; everything saras holds for it goes with it, and of its members
 * those who are members of nothing else, who go first. `on` is a transaction: nobody is left
 * a member of nothing.
 */
export async function forgetOrganization(on: Sql, organizationId: number): Promise<void> {
  await on.run(`DELETE FROM replies WHERE email_id IS NULL AND org_id = $1`, [organizationId]);
  await on.run(`DELETE FROM users WHERE id IN (${ITS_OWN})`, [organizationId]);
  await on.run('DELETE FROM organizations WHERE id = $1', [organizationId]);
}

/** Each member of an organisation, with how many personal mailboxes they connected and whether they have a second factor. */
export const membersListed = (db: Sql, organizationId: number): Promise<(Omit<Member, 'createdAt'> & { createdAt: Date })[]> =>
  db.query(
    `SELECT u.id, u.email, u.name, m.role, m.created_at AS "createdAt", (SELECT count(*)::int FROM accounts a WHERE a.user_id = u.id AND NOT a.shared) AS mailboxes,
            u.totp_secret_enc IS NOT NULL AS "secondFactor"
     FROM users u JOIN memberships m ON m.user_id = u.id WHERE m.org_id = $1 ORDER BY u.id`,
    [organizationId],
  );
