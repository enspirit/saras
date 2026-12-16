// State: what a member chose for themselves, and what an organisation is set up with.
import type { Sql } from '../../../tooling/db.ts';

const OF_MEMBER = { name: 'name', language: 'language', signature: 'signature' } as const;
const OF_ORGANIZATION = { name: 'name', writing: 'automation', workflow: 'workflow', model: 'model', sealedKey: 'openrouter_key_enc', archivesOneWay: 'archive_one_way' } as const;

/** Keeps one of a member's own settings. */
export const keepOfMember = async (db: Sql, memberId: number, setting: keyof typeof OF_MEMBER, value: string): Promise<void> =>
  void (await db.run(`UPDATE users SET ${OF_MEMBER[setting]} = $1 WHERE id = $2`, [value, memberId]));

/** Keeps one of an organisation's settings. Its key arrives sealed, or null when it has none. */
export const keepOfOrganization = async (db: Sql, organizationId: number, setting: keyof typeof OF_ORGANIZATION, value: string | boolean | null): Promise<void> =>
  void (await db.run(`UPDATE organizations SET ${OF_ORGANIZATION[setting]} = $1 WHERE id = $2`, [value, organizationId]));

/** Whether an organisation leaves what saras archived in its mailboxes where it is, when no case wants it archived any more (decision 0100); it is put back, until it says so. */
export const archivesOneWay = async (db: Sql, organizationId: number): Promise<boolean> =>
  Boolean((await db.one<{ one_way: boolean }>('SELECT archive_one_way AS one_way FROM organizations WHERE id = $1', [organizationId]))?.one_way);
