// EditAttribute — an administrator changes an attribute. Of the pre-configured one ("Stands in")
// only how it is decided and the colours of its values change: its name and its values are
// fixed, because the application relies on them.
import { STATUS } from '../../../shared/attribute.ts';
import type { Attribute } from '../../../shared/attribute.ts';
import { isAdministrator } from '../access/computations/access.ts';
import { attributeGiven, decidedByRule, deciderGiven, recolored } from './computations/attributes.ts';
import { clipped } from '../given.ts';
import { operation } from '../operation.ts';
import { accepted } from '../refusal.ts';
import { attributeOf, changeAttribute, keepSystemAttribute } from './state/attributes.ts';
import type { Actor, Transacted } from '../world.ts';
import { isDecidable } from './attribute-rules.ts';
import { keepOfOrganization } from '../access/state/settings.ts';

/** How the pre-configured attribute is decided and the colours of its values: nothing else of it. */
async function editSystem({ db }: Transacted, { organization }: Actor, { key, values }: Attribute, given: Record<string, unknown>): Promise<void> {
  const decidedBy = accepted(deciderGiven(given.decidedBy));
  const elo = clipped(given.elo, 4000);
  isDecidable({ decidedBy, elo });
  await keepSystemAttribute(db, organization.id, { key, decidedBy, elo, values: recolored(values, given.values) });
  if (key !== STATUS) return;
  await keepOfOrganization(db, organization.id, 'skipAutomated', decidedByRule(decidedBy));
  Object.assign(organization, { skip_automated: decidedByRule(decidedBy) });
}

async function editMade({ db }: Transacted, { organization }: Actor, key: string, given: Record<string, unknown>): Promise<void> {
  const attribute = accepted(attributeGiven(given));
  isDecidable(attribute);
  await changeAttribute(db, organization.id, key, attribute);
}

export const editAttribute = operation({
  name: 'EditAttribute',
  call: async (world, actor: Actor, key: unknown, given: Record<string, unknown>): Promise<Attribute> => {
    accepted(isAdministrator(actor));
    const kept = await attributeOf(world.db, actor.organization, key);
    await (kept.system ? editSystem(world, actor, kept, given) : editMade(world, actor, kept.key, given));
    return attributeOf(world.db, actor.organization, kept.key);
  },
});
