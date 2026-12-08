// The values a member may mark an email's thread as, and how each is named: the organisation's values of
// "Stands in", but replied, which a reply says and no one marks. Their names are the attribute's own (step 3 of decision 0041).
import { STATUS } from '../../shared/attribute.ts';
import type { Attribute, AttributeValue } from '../../shared/attribute.ts';
import { session } from '../session.ts';
import { valueLabel } from './attribute-names.ts';

/** "Stands in", as the session has it. */
export const standsIn = (): Attribute | undefined => session.attributes.find((attribute) => attribute.key === STATUS);

/** The values one may mark a thread as. */
export const markableValues = (): AttributeValue[] => (standsIn()?.values ?? []).filter((value) => value.key !== 'sent');

/** The name a value is shown with, in the reader's language. */
export const nameOf = (value: AttributeValue): string => (standsIn() ? valueLabel(standsIn()!, value) : value.label);

/** The natural next steps of a value of "Stands in", as the buttons a member is offered first. */
export const naturalNextOf = (key: string): AttributeValue[] => {
  const next = standsIn()?.values.find((value) => value.key === key)?.next ?? [];
  return (standsIn()?.values ?? []).filter((value) => next.includes(value.key));
};
