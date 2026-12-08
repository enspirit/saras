// CreateAttribute — an administrator gives the organisation's emails one more attribute: a
// choice among values they define, or a member of the organisation.
import type { Attribute } from '../../../shared/attribute.ts';
import { isAdministrator } from '../access/computations/access.ts';
import { attributeGiven } from './computations/attributes.ts';
import { operation } from '../operation.ts';
import { accepted } from '../refusal.ts';
import { addAttribute, attributeOf } from './state/attributes.ts';
import type { Actor } from '../world.ts';
import { isDecidable } from './attribute-rules.ts';

export const createAttribute = operation({
  name: 'CreateAttribute',
  call: async ({ db }, actor: Actor, given: Record<string, unknown>): Promise<Attribute> => {
    accepted(isAdministrator(actor));
    const attribute = accepted(attributeGiven(given));
    isDecidable(attribute);
    return attributeOf(db, actor.organization, await addAttribute(db, actor.organization.id, attribute));
  },
});
