// What a rule on a stay and a case of the mailbox have that the other rules have not (decisions 0099, 0100), in the same dialog
// (line-fields.ts): the steps a line may name, by name or by kind, and, in the same list of conditions, the values the conversation
// has, by attribute, each there only when the line has it, as any condition.

import type { Attribute } from '../../shared/attribute.ts';
import type { Having, LineEvent, SortingLineGiven } from '../../shared/rule.ts';
import { STEP_KINDS } from '../../shared/workflow.ts';
import { t } from '../i18n.ts';
import { attributeCondition } from './attribute-conditions.ts';
import type { PickedCondition } from './attribute-conditions.ts';
import { nameOfStep, steps } from './marks.ts';
import type { Condition, PickOption } from '../ui/molecules/condition-list.ts';

/** The steps a line may name, by name, then every step of a kind. */
export const stepChoices = (): PickOption[] => [
  ...steps().map(({ key, label, color }) => ({ key, label: nameOfStep(key) || label, color, group: t('rules.groupSteps') })),
  ...STEP_KINDS.map((kind) => ({ key: kind, label: t('rules.everyStepOfKind', { kind }), group: t('rules.groupKinds') })),
];

/** The values asked, a condition per attribute of the organisation. */
export interface More {
  having: { key: string; condition: PickedCondition }[];
}

/** Those of a rule on a stay or of a case; none, of a rule on a conversation that starts or on a reply. */
export function moreOf(on: LineEvent, start: { having?: Having | null }, attributes: Attribute[]): More | null {
  if (on !== 'in' && on !== 'stay') return null;
  return { having: attributes.map((attribute) => ({ key: attribute.key, condition: attributeCondition(attribute, start.having?.[attribute.key] ?? [], () => {}) })) };
}

export const moreConditions = (m: More): Condition[] => m.having.map(({ condition }) => condition);

/** Those of them a line starts with: the attributes it asks values of. */
export const morePresent = (m: More): string[] => m.having.filter(({ condition }) => condition.has).map(({ condition }) => condition.key);

/** What they say as written: values only where the condition is there and names some. */
export function moreWritten(m: More, there: string[]): Pick<SortingLineGiven, 'having'> {
  const having = m.having.filter(({ condition }) => there.includes(condition.key) && condition.values().length).map(({ key, condition }) => [key, condition.values()]);
  return having.length ? { having: Object.fromEntries(having) } : {};
}
