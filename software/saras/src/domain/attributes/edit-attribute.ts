// EditAttribute — an administrator changes an attribute. Of the pre-configured one ("Stands in")
// only the colours of its values change: its name and its values are fixed, because the
// application relies on them.
import type { Attribute } from '../../../shared/attribute.ts';
import { isAdministrator } from '../access/computations/access.ts';
import { attributeGiven, recolored } from './computations/attributes.ts';
import { operation } from '../operation.ts';
import { accepted } from '../refusal.ts';
import { attributeOf, changeAttribute, keepSystemAttribute } from './state/attributes.ts';
import type { Actor } from '../world.ts';

export const editAttribute = operation({
  name: 'EditAttribute',
  call: async ({ db }, actor: Actor, key: unknown, given: Record<string, unknown>): Promise<Attribute> => {
    accepted(isAdministrator(actor));
    const kept = await attributeOf(db, actor.organization, key);
    if (kept.system) await keepSystemAttribute(db, actor.organization.id, { key: kept.key, values: recolored(kept.values, given.values) });
    else await changeAttribute(db, actor.organization.id, kept.key, accepted(attributeGiven(given)));
    return attributeOf(db, actor.organization, kept.key);
  },
});
