// What CreateOrganization and StartOrganization have in common: an organisation starts with
// one prompt and one attribute of its own, a priority, in the language of who makes it.
import type { Db } from '../../tooling/db.ts';
import { firstAttributes } from '../attributes/first-attributes.ts';
import { addAttribute } from '../state/attributes.ts';
import { addFirstPrompt } from '../state/members.ts';

/** `on` is the transaction the organisation is made in. */
export async function furnishOrganization(on: Db, organizationId: number, memberId: number, language: string): Promise<void> {
  await addFirstPrompt(on, organizationId, memberId, language);
  for (const attribute of firstAttributes(language)) await addAttribute(on, organizationId, attribute);
}
