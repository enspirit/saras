// What a mailbox rule has that a sorting rule has not (decision 0098), in the same three parts of the same dialog (line-fields.ts).
// When: a conversation moves. Only if: the same list of conditions, with two more, the steps it leaves and those it reaches, there
// only when the rule names some, as any condition. Then, in the mailbox: its emails are marked read, archived, or put back.

import { MAILBOX_ASKS } from '../../shared/rule.ts';
import type { MailboxAsk, SortingLineGiven, StepNamed } from '../../shared/rule.ts';
import { STEP_KINDS } from '../../shared/workflow.ts';
import { t } from '../i18n.ts';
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
}

export const moveFields = (start: { standingIn?: StepNamed[] | null; reaching?: StepNamed[] | null; asks?: MailboxAsk[] | null }): MoveFields => ({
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
];

/** Those of the two a rule starts with: the ones it names steps for. */
export const movePresent = (start: { standingIn?: StepNamed[] | null; reaching?: StepNamed[] | null }): string[] => [...(start.standingIn ? ['leaving'] : []), ...(start.reaching ? ['reaching'] : [])];

/** The Then part of a mailbox rule: what becomes of its emails, in the mailbox. */
export const moveThen = (f: MoveFields): Child => FormSection(t('rules.thenInMailbox'), FormLines(FormLine(t('rules.itsEmails'), f.asks.element)));

/** What a mailbox rule says as written: steps only where the condition is there and names some; it gives the conversation nothing. */
export function moveWritten(f: MoveFields, there: string[]): Pick<SortingLineGiven, 'on' | 'standingIn' | 'reaching' | 'asks' | 'gives'> {
  const named = (key: string, picker: ValuePickerHandle): StepNamed[] => (there.includes(key) ? (picker.values() as StepNamed[]) : []);
  const [leaving, reaching] = [named('leaving', f.leaving), named('reaching', f.reaching)];
  return { on: 'move', ...(leaving.length ? { standingIn: leaving } : {}), ...(reaching.length ? { reaching } : {}), asks: f.asks.values() as MailboxAsk[], gives: {} };
}
