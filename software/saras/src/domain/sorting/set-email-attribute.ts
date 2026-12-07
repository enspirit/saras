// SetEmailAttribute — a member gives an email a value for an attribute by hand, or takes it away.
//
//   DomPre   an email, and an attribute of the organisation
//   DomPost  the email has this value for the attribute, as the member's — or none
//   ReqPre   the member may use the email's mailbox
//            the value is one of the attribute's
//            not "Stands in": where an email stands is changed by acting on it (the sorting corrections, a reply)
//   ReqPost  a value set by hand is not overwritten by later sorting
import { STATUS } from '../../../shared/attribute.ts';
import type { Attribute } from '../../../shared/attribute.ts';
import { operation } from '../operation.ts';
import { Refusal } from '../refusal.ts';
import { attributeOf } from '../attributes/state/attributes.ts';
import { emailFor, forgetValue, keepValue } from '../emails/state/emails.ts';
import type { Actor } from '../world.ts';

/** ReqPre: null to take the value away, or one of the attribute's values, by its key. */
export function valueOf(attribute: Attribute, given: unknown): string | null {
  if (given === null || given === '') return null;
  const value = attribute.values.find((v) => v.key === String(given));
  if (!value || attribute.key === STATUS) throw new Refusal('invalid', 'attributes.valueUnknown');
  return value.key;
}

export const setEmailAttribute = operation({
  name: 'SetEmailAttribute',
  call: async ({ db }, actor: Actor, emailId: unknown, key: unknown, given: unknown): Promise<void> => {
    const email = await emailFor(db, actor, emailId);
    const attribute = await attributeOf(db, actor.organization, key);
    const value = valueOf(attribute, given);
    await (value === null ? forgetValue(db, email.id, attribute.key) : keepValue(db, email.id, attribute.key, value));
  },
});
