// SetAttributeOfSelection — a member gives several emails, at once, a value for an attribute by
// hand, or takes it away from them.
//
//   DomPre   emails the member may see: those ticked, or all of a box or a board, as searched;
//            an attribute of the organisation
//   DomPost  each of them has this value for the attribute, as the member's — or none
//   ReqPre   the value is one of the attribute's; not "Stands in" (as SetEmailAttribute);
//            at most TICKED_MAX emails ticked
//   ReqPost  one statement for all of them, whatever their number; their other values are kept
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
