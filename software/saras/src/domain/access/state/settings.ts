// State: what a member chose for themselves, and what an organisation is set up with.
import type { Sql } from '../../../tooling/db.ts';

const OF_MEMBER = { name: 'name', language: 'language', signature: 'signature' } as const;
const OF_ORGANIZATION = { name: 'name', writing: 'automation', skipAutomated: 'skip_automated', model: 'model', sealedKey: 'openrouter_key_enc' } as const;

/** Keeps one of a member's own settings. */
export const keepOfMember = async (db: Sql, memberId: number, setting: keyof typeof OF_MEMBER, value: string): Promise<void> =>
  void (await db.run(`UPDATE users SET ${OF_MEMBER[setting]} = $1 WHERE id = $2`, [value, memberId]));

/** Keeps one of an organisation's settings. Its key arrives sealed, or null when it has none. */
export const keepOfOrganization = async (db: Sql, organizationId: number, setting: keyof typeof OF_ORGANIZATION, value: string | boolean | null): Promise<void> =>
  void (await db.run(`UPDATE organizations SET ${OF_ORGANIZATION[setting]} = $1 WHERE id = $2`, [value, organizationId]));
