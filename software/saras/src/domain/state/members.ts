// State: the people, their membership of an organisation, and the organisations themselves.
//
// Who is a member of which organisation, and with which role, is read from `memberships`. It
// is still written in `users.org_id` and `users.role`, where a server of the version before
// reads it while an upgrade is under way: the database gives each row of `users` the
// membership it says (migration 0009). Each person has one membership so far.
import { defaultPrompts } from '../prompts/ready-made-prompts.ts';
import type { Db } from '../../tooling/db.ts';
import type { MemberRow, Role, UserRow } from '../model/member.ts';
import type { OrganizationRow } from '../model/organization.ts';
import { Refusal } from '../refusal.ts';

export const installationIsEmpty = async (db: Db): Promise<boolean> => !(await db.one('SELECT 1 FROM users LIMIT 1'));

export const addressIsTaken = async (db: Db, address: string): Promise<boolean> => Boolean(await db.one('SELECT 1 FROM users WHERE email = $1', [address]));

export const memberByAddress = (db: Db, address: string): Promise<UserRow | undefined> => db.one<UserRow>('SELECT * FROM users WHERE email = $1', [address]);

/** The member of this organisation with this number, with their role in it; refused as not found otherwise. */
export async function memberOf(db: Db, organizationId: number, id: unknown): Promise<MemberRow> {
  const member = await db.one<MemberRow>('SELECT u.*, m.role FROM users u JOIN memberships m ON m.user_id = u.id WHERE u.id = $1 AND m.org_id = $2', [Number(id) || 0, organizationId]);
  if (!member) throw new Refusal('notFound', 'members.notFound');
  return member;
}

export const organizationById = async (db: Db, id: number): Promise<OrganizationRow> => (await db.one<OrganizationRow>('SELECT * FROM organizations WHERE id = $1', [id]))!;

export const memberById = async (db: Db, id: number): Promise<UserRow> => (await db.one<UserRow>('SELECT * FROM users WHERE id = $1', [id]))!;

export async function administratorsOf(db: Db, organizationId: number): Promise<number> {
  const counted = await db.one<{ n: number }>(`SELECT count(*)::int AS n FROM memberships WHERE role = 'admin' AND org_id = $1`, [organizationId]);
  return counted!.n;
}

export async function addOrganization(db: Db, organization: { name: string; skipAutomated: boolean }): Promise<number> {
  const created = await db.one<{ id: number }>('INSERT INTO organizations (name, skip_automated) VALUES ($1, $2) RETURNING id', [organization.name, organization.skipAutomated]);
  return created!.id;
}

export async function addMember(db: Db, member: { organizationId: number; address: string; passwordHash: string; role: Role; language: string; name: string }): Promise<number> {
  const created = await db.one<{ id: number }>('INSERT INTO users (org_id, email, password_hash, role, language, name) VALUES ($1, $2, $3, $4, $5, $6) RETURNING id', [
    member.organizationId,
    member.address,
    member.passwordHash,
    member.role,
    member.language,
    member.name,
  ]);
  return created!.id;
}

/** The prompt an organisation starts with, in its creator's language. */
export async function addFirstPrompt(db: Db, organizationId: number, memberId: number, language: string): Promise<void> {
  // prompts.user_id records who created a prompt. One only, the general case: the others
  // are ready-made prompts the administrators add when they want them.
  for (const p of defaultPrompts(language).slice(0, 1)) {
    await db.run('INSERT INTO prompts (org_id, user_id, name, description, system_prompt) VALUES ($1, $2, $3, $4, $5)', [organizationId, memberId, p.name, p.description, p.systemPrompt]);
  }
}

/** The role of a member in their organisation. */
export const setRole = async (db: Db, memberId: number, role: Role): Promise<void> => void (await db.run('UPDATE users SET role = $1 WHERE id = $2', [role, memberId]));

export const setPassword = async (db: Db, memberId: number, passwordHash: string): Promise<void> =>
  void (await db.run('UPDATE users SET password_hash = $1 WHERE id = $2', [passwordHash, memberId]));

/** The administrator who has been one of the organisation's members the longest, this member aside. */
export async function longestStandingAdministrator(db: Db, organizationId: number, exceptId: number): Promise<number | undefined> {
  const found = await db.one<{ id: number }>(`SELECT user_id AS id FROM memberships WHERE org_id = $1 AND role = 'admin' AND user_id <> $2 ORDER BY user_id LIMIT 1`, [organizationId, exceptId]);
  return found?.id;
}

/** The prompts a member created, the shared mailboxes they connected and the boards they shared pass to another member. */
export async function handOverWhatTheyMade(db: Db, fromId: number, toId: number): Promise<void> {
  await db.run('UPDATE prompts SET user_id = $1 WHERE user_id = $2', [toId, fromId]);
  await db.run('UPDATE accounts SET user_id = $1 WHERE user_id = $2 AND shared', [toId, fromId]);
  await db.run('UPDATE boards SET user_id = $1 WHERE user_id = $2 AND shared', [toId, fromId]);
}

/** Forgets a member; what is theirs alone (sessions, personal mailboxes and what was kept from them) goes with them. */
export const forgetMember = async (db: Db, memberId: number): Promise<void> => void (await db.run('DELETE FROM users WHERE id = $1', [memberId]));

/** Forgets an organisation; everything saras holds for it goes with it. */
export const forgetOrganization = async (db: Db, organizationId: number): Promise<void> => void (await db.run('DELETE FROM organizations WHERE id = $1', [organizationId]));
