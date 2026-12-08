// SetAttributeOfSelection — a member gives several emails, at once, a value for an attribute by
// hand, or takes it away from them.
import type { SelectionDone } from '../../../shared/email.ts';
import { selectionGiven } from '../emails/computations/selection.ts';
import { operation } from '../operation.ts';
import { accepted } from '../refusal.ts';
import { attributeOf } from '../attributes/state/attributes.ts';
import { giveValueToSelection } from '../emails/state/selections.ts';
import { selectionConditions } from '../boards/state/views.ts';
import type { Actor } from '../world.ts';
import { valueOf } from './set-email-attribute.ts';

export const setAttributeOfSelection = operation({
  name: 'SetAttributeOfSelection',
  call: async ({ db }, actor: Actor, given: unknown, key: unknown, value: unknown): Promise<SelectionDone> => {
    const selection = accepted(selectionGiven(given));
    const attribute = await attributeOf(db, actor.organization, key);
    const conditions = await selectionConditions(db, actor, selection);
    return { changed: await giveValueToSelection(db, actor, conditions, attribute.key, valueOf(attribute, value)) };
  },
});
