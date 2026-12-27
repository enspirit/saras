// State: what a member chose for themselves, and what an organisation is set up with.
import type { Sql } from '../../../tooling/db.ts';

const OF_MEMBER = { name: 'name', language: 'language', signature: 'signature' } as const;
const OF_ORGANIZATION = { name: 'name', writing: 'automation', workflow: 'workflow', model: 'model', sealedKey: 'openrouter_key_enc', archivesOneWay: 'archive_one_way', boardKeys: 'board_keys' } as const;

/** Keeps one of a member's own settings. */
export const keepOfMember = async (db: Sql, memberId: number, setting: keyof typeof OF_MEMBER, value: string): Promise<void> =>
  void (await db.run(`UPDATE users SET ${OF_MEMBER[setting]} = $1 WHERE id = $2`, [value, memberId]));

/** Keeps one of an organisation's settings. Its key arrives sealed, or null when it has none. */
export const keepOfOrganization = async (db: Sql, organizationId: number, setting: keyof typeof OF_ORGANIZATION, value: string | boolean | null): Promise<void> =>
  void (await db.run(`UPDATE organizations SET ${OF_ORGANIZATION[setting]} = $1 WHERE id = $2`, [value, organizationId]));

/** Whether an organisation leaves what saras archived in its mailboxes where it is, when no case wants it archived any more (decision 0100); it is put back, until it says so. */
export const archivesOneWay = async (db: Sql, organizationId: number): Promise<boolean> =>
  Boolean((await db.one<{ one_way: boolean }>('SELECT archive_one_way AS one_way FROM organizations WHERE id = $1', [organizationId]))?.one_way);

/** For how many days after a furnishing an organisation is reset with a confirmation alone (decision 0143). */
const JUST_FURNISHED_DAYS = 7;

/** Notes that an organisation was furnished now, or that it is as one that starts: furnished never. */
export const noteFurnished = async (db: Sql, organizationId: number, furnished: boolean): Promise<void> =>
  void (await db.run('UPDATE organizations SET furnished_at = CASE WHEN $2 THEN now() END WHERE id = $1', [organizationId, furnished]));

/** Whether an organisation starts: it was furnished never, and has no mailbox, whoever's. */
export const startsNow = async (db: Sql, organizationId: number): Promise<boolean> =>
  Boolean(await db.one('SELECT 1 FROM organizations o WHERE o.id = $1 AND o.furnished_at IS NULL AND NOT EXISTS (SELECT 1 FROM accounts a WHERE a.org_id = o.id)', [organizationId]));

/** Whether an organisation was furnished a few days ago at most. */
export const justFurnished = async (db: Sql, organizationId: number): Promise<boolean> =>
  Boolean(await db.one('SELECT 1 FROM organizations WHERE id = $1 AND furnished_at > now() - make_interval(days => $2)', [organizationId, JUST_FURNISHED_DAYS]));
