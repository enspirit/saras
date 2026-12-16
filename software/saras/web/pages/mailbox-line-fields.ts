// What a mailbox rule has that a sorting rule has not (decision 0098), in the same three parts of the same dialog (line-fields.ts).
// When: a conversation moves. Only if: the same list of conditions, with two more, the steps it leaves and those it reaches, there
// only when the rule names some, as any condition. Then, in the mailbox: its emails are marked read, archived, or put back.

import { MAILBOX_ASKS } from '../../shared/rule.ts';
import type { Attribute } from '../../shared/attribute.ts';
import type { Having, MailboxAsk, SortingLineGiven, StepNamed } from '../../shared/rule.ts';
import { STEP_KINDS } from '../../shared/workflow.ts';
import { t } from '../i18n.ts';
import { attributeCondition } from './attribute-conditions.ts';
import type { PickedCondition } from './attribute-conditions.ts';
import { nameOfStep, steps } from './marks.ts';
import { Text } from '../ui/atoms/text.ts';
import type { Child } from '../ui/dom.ts';
import { ValuePicker } from '../ui/molecules/condition-list.ts';
import type { Condition, PickOption, ValuePickerHandle } from '../ui/molecules/condition-list.ts';
import { FormLine, FormLines, FormSection } from '../ui/molecules/form.ts';

/** The steps a line may name, by name, then every step of a kind. */
export const stepChoices = (): PickOption[] => [
  ...steps().map(({ key, label, color }) => ({ key, label: nameOfStep(key) || label, color, group: t('rules.groupSteps') })),
  ...STEP_KINDS.map((kind) => ({ key: kind, label: t('rules.everyStepOfKind', { kind }), group: t('rules.groupKinds') })),
];

/** The steps a move leaves or reaches. */
const movePicker = (picked: StepNamed[] | null | undefined): ValuePickerHandle => ValuePicker({
  options: stepChoices(), picked: picked ?? [],
  addLabel: t('boards.orValue'), noneLabel: t('rules.chooseAsk'), removeLabel: (label) => t('boards.removeValue', { label }),
});

/** What a mailbox rule says besides its conditions: the steps left, the steps reached, and what it asks of the mailbox. */
export interface MoveFields {
  leaving: ValuePickerHandle;
  reaching: ValuePickerHandle;
  asks: ValuePickerHandle;
  /** The values it asks the conversation to have, a condition per attribute of the organisation. */
  having: { key: string; condition: PickedCondition }[];
}

/** What a mailbox rule starts from, besides its conditions on the email. */
export interface MoveStart { standingIn?: StepNamed[] | null; reaching?: StepNamed[] | null; asks?: MailboxAsk[] | null; having?: Having | null }

export const moveFields = (start: MoveStart, attributes: Attribute[]): MoveFields => ({
  having: attributes.map((attribute) => ({ key: attribute.key, condition: attributeCondition(attribute, start.having?.[attribute.key] ?? [], () => {}) })),
  leaving: movePicker(start.standingIn),
  reaching: movePicker(start.reaching),
  asks: ValuePicker({
    options: MAILBOX_ASKS.map((ask) => ({ key: ask, label: t('rules.ask', { ask }) })), picked: start.asks ?? [],
    addLabel: t('rules.orAlso'), noneLabel: t('rules.chooseAsk'), removeLabel: (label) => t('boards.removeValue', { label }),
  }),
});

/** The When part of a mailbox rule: a conversation moves. From where and to where are conditions. */
export const moveWhen = (): HTMLElement => FormSection(t('rules.when'), Text({}, t('rules.onMove')));

/** The two conditions a mailbox rule may add to those of any rule: the steps the conversation leaves, and those it reaches. */
export const moveConditions = (f: MoveFields): Condition[] => [
  { key: 'leaving', name: t('rules.fromStep'), verb: '', control: f.leaving.element, group: t('rules.groupMove') },
  { key: 'reaching', name: t('rules.toStep'), verb: '', control: f.reaching.element, group: t('rules.groupMove') },
  ...f.having.map(({ condition }) => condition),
];

/** Those of them a rule starts with: the steps it names, the attributes it asks values of. */
export const movePresent = (start: MoveStart, f: MoveFields): string[] =>
  [...(start.standingIn ? ['leaving'] : []), ...(start.reaching ? ['reaching'] : []), ...f.having.filter(({ condition }) => condition.has).map(({ condition }) => condition.key)];

/** The Then part of a mailbox rule: what becomes of its emails, in the mailbox. */
export const moveThen = (f: MoveFields): Child => FormSection(t('rules.thenInMailbox'), FormLines(FormLine(t('rules.itsEmails'), f.asks.element)));

/** What a mailbox rule says as written: steps only where the condition is there and names some; it gives the conversation nothing. */
export function moveWritten(f: MoveFields, there: string[]): Pick<SortingLineGiven, 'on' | 'standingIn' | 'reaching' | 'asks' | 'having' | 'gives'> {
  const having = f.having.filter(({ condition }) => there.includes(condition.key) && condition.values().length).map(({ key, condition }) => [key, condition.values()]);
  const named = (key: string, picker: ValuePickerHandle): StepNamed[] => (there.includes(key) ? (picker.values() as StepNamed[]) : []);
  const [leaving, reaching] = [named('leaving', f.leaving), named('reaching', f.reaching)];
  return { on: 'move', ...(leaving.length ? { standingIn: leaving } : {}), ...(reaching.length ? { reaching } : {}), asks: f.asks.values() as MailboxAsk[], ...(having.length ? { having: Object.fromEntries(having) } : {}), gives: {} };
}
