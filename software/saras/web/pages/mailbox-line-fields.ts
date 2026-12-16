// What a rule on a move or on a stay has that the others have not (decisions 0098, 0099), in the same three parts of the same dialog
// (line-fields.ts). Only if: the same list of conditions, with more: of a move, the steps it leaves and those it reaches; of either,
// the values the conversation has, by attribute; each there only when the rule has it, as any condition. Then, of a mailbox rule,
// in the mailbox: its emails are marked read, archived, put back, or deleted.

import { MAILBOX_ASKS } from '../../shared/rule.ts';
import type { Attribute } from '../../shared/attribute.ts';
import type { Having, LineEvent, MailboxAsk, SortingLineGiven, StepNamed } from '../../shared/rule.ts';
import { STEP_KINDS } from '../../shared/workflow.ts';
import { t } from '../i18n.ts';
import { attributeCondition } from './attribute-conditions.ts';
import type { PickedCondition } from './attribute-conditions.ts';
import { nameOfStep, steps } from './marks.ts';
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

/** The conditions only some rules have: of a move, the steps left and reached; of a move or a stay, the values asked, a condition per attribute of the organisation. */
export interface More {
  leaving: ValuePickerHandle | null;
  reaching: ValuePickerHandle | null;
  having: { key: string; condition: PickedCondition }[];
}

/** What they start from. */
export interface MoreStart { standingIn?: StepNamed[] | null; reaching?: StepNamed[] | null; having?: Having | null }

/** Those of a rule on this event; none, of one on a conversation that starts or a reply. */
export function moreOf(on: LineEvent, start: MoreStart, attributes: Attribute[]): More | null {
  if (on !== 'move' && on !== 'stay') return null;
  const having = attributes.map((attribute) => ({ key: attribute.key, condition: attributeCondition(attribute, start.having?.[attribute.key] ?? [], () => {}) }));
  return on === 'move' ? { having, leaving: movePicker(start.standingIn), reaching: movePicker(start.reaching) } : { having, leaving: null, reaching: null };
}

const stepCondition = (key: string, name: string, picker: ValuePickerHandle | null): Condition[] => (picker ? [{ key, name, verb: '', control: picker.element, group: t('rules.groupMove') }] : []);

export const moreConditions = (m: More): Condition[] => [
  ...stepCondition('leaving', t('rules.fromStep'), m.leaving), ...stepCondition('reaching', t('rules.toStep'), m.reaching), ...m.having.map(({ condition }) => condition),
];

/** Those of them a rule starts with: the steps it names, the attributes it asks values of. */
export const morePresent = (start: MoreStart, m: More): string[] =>
  [...(m.leaving && start.standingIn ? ['leaving'] : []), ...(m.reaching && start.reaching ? ['reaching'] : []), ...m.having.filter(({ condition }) => condition.has).map(({ condition }) => condition.key)];

/** What they say as written: steps and values only where the condition is there and names some. */
export function moreWritten(m: More, there: string[]): Pick<SortingLineGiven, 'standingIn' | 'reaching' | 'having'> {
  const having = m.having.filter(({ condition }) => there.includes(condition.key) && condition.values().length).map(({ key, condition }) => [key, condition.values()]);
  const named = (key: string, picker: ValuePickerHandle | null): StepNamed[] => (picker && there.includes(key) ? (picker.values() as StepNamed[]) : []);
  const [leaving, reaching] = [named('leaving', m.leaving), named('reaching', m.reaching)];
  return { ...(leaving.length ? { standingIn: leaving } : {}), ...(reaching.length ? { reaching } : {}), ...(having.length ? { having: Object.fromEntries(having) } : {}) };
}

/** What a mailbox rule asks of the mailbox. */
export const asksPicker = (asks: MailboxAsk[] | null | undefined): ValuePickerHandle => ValuePicker({
  options: MAILBOX_ASKS.map((ask) => ({ key: ask, label: t('rules.ask', { ask }) })), picked: asks ?? [],
  addLabel: t('rules.orAlso'), noneLabel: t('rules.chooseAsk'), removeLabel: (label) => t('boards.removeValue', { label }),
});

/** The Then part of a mailbox rule: what becomes of its emails, in the mailbox. */
export const asksThen = (asks: ValuePickerHandle): Child => FormSection(t('rules.thenInMailbox'), FormLines(FormLine(t('rules.itsEmails'), asks.element)));
