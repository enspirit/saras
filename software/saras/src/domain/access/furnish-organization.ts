// What CreateOrganization and StartOrganization have in common: an organisation starts with
// one prompt and one attribute of its own, a priority, in the language of who makes it.
import type { Sql } from '../../tooling/db.ts';
import { firstAttributes } from '../attributes/first-attributes.ts';
import { addAttribute } from '../attributes/state/attributes.ts';
import { addFirstPrompt } from './state/members.ts';

/** In the transaction the organisation is made in: that of the operation that makes it. */
export async function furnishOrganization(db: Sql, organizationId: number, memberId: number, language: string): Promise<void> {
  await addFirstPrompt(db, organizationId, memberId, language);
  for (const attribute of firstAttributes(language)) await addAttribute(db, organizationId, attribute);
}
