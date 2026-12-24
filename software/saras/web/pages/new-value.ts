// A value typed where one is chosen, and missing: on a conversation, or in the dialog of a rule. It joins the end of the values of its attribute.

import { VALUE_COLORS } from '../../shared/attribute.ts';
import type { Attribute, AttributeValue, ValueColor, ValueGiven } from '../../shared/attribute.ts';
import { editAttribute } from '../api/attributes.ts';
import { t } from '../i18n.ts';
import { run } from '../operation.ts';
import { isAdmin } from '../session.ts';
import { attributeName } from './attribute-names.ts';

/** Only an administrator adds a value, and only to a choice of the organisation's own. */
export const canAddTo = (attribute: Attribute): boolean => isAdmin() && attribute.kind === 'choice' && !attribute.system;

/** The colour a new value takes: the first no value has yet, grey once all are taken. */
const nextColor = ({ values }: Attribute): ValueColor => VALUE_COLORS.find((c) => c !== 'grey' && !values.some((v) => v.color === c)) ?? 'grey';

/** The value an attribute has already of what is typed, whatever its case. */
export const valueSaid = ({ values }: Attribute, label: string): AttributeValue | undefined => values.find((v) => v.label.toLowerCase() === label.toLowerCase());

/** The values of an attribute with one more at their end: those it has keep their keys and their colours. */
export const withValue = (attribute: Attribute, label: string): ValueGiven[] =>
  [...attribute.values.map((v) => ({ key: v.key, label: v.label, color: v.color ?? 'grey' })), { label, color: nextColor(attribute) }];

/** EditAttribute: the value typed, added to the attribute, which is brought up to date; one it has already, whatever its case, is that one. Fails, saying why, when it was not added. */
export async function valueTyped(attribute: Attribute, label: string): Promise<AttributeValue> {
  const known = valueSaid(attribute, label);
  if (known) return known;
  Object.assign(attribute, await run(editAttribute, attribute.key, { name: attribute.name, kind: attribute.kind, values: withValue(attribute, label) }));
  // The server keeps so many values and no more: the one typed may not be among those it answers.
  const added = attribute.values.find((v) => v.label === label);
  if (!added) throw new Error(t('attributes.valueNotAdded', { name: attributeName(attribute) }));
  return added;
}
