// What a mailbox rule has that a sorting rule has not (decision 0098), in the same three parts of the same dialog (line-fields.ts).
// When: a conversation moves, from the steps it names to those it names, any when it names none. Then, in the mailbox: its emails
// are marked read, archived, or put back. Only if is the same list of conditions.

import { MAILBOX_ASKS } from '../../shared/rule.ts';
import type { MailboxAsk, SortingLineGiven, StepNamed } from '../../shared/rule.ts';
import { STEP_KINDS } from '../../shared/workflow.ts';
import { t } from '../i18n.ts';
import { nameOfStep, steps } from './marks.ts';
import { Text } from '../ui/atoms/text.ts';
import type { Child } from '../ui/dom.ts';
import { ValuePicker } from '../ui/molecules/condition-list.ts';
import type { PickOption, ValuePickerHandle } from '../ui/molecules/condition-list.ts';
import { FormLine, FormLines, FormSection } from '../ui/molecules/form.ts';

/** The steps a line may name, by name, then every step of a kind. */
export const stepChoices = (): PickOption[] => [
  ...steps().map(({ key, label, color }) => ({ key, label: nameOfStep(key) || label, color })),
  ...STEP_KINDS.map((kind) => ({ key: kind, label: t('rules.everyStepOfKind', { kind }) })),
];

/** The steps a move leaves or reaches: none picked is any step, and says so. */
const movePicker = (picked: StepNamed[] | null | undefined): ValuePickerHandle => ValuePicker({
  options: stepChoices(), picked: picked ?? [],
  addLabel: t('boards.orValue'), noneLabel: t('rules.anyStep'), removeLabel: (label) => t('boards.removeValue', { label }),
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

/** The When part of a mailbox rule: a conversation moves, from these steps, to these. */
export const moveWhen = (f: MoveFields): HTMLElement =>
  FormSection(t('rules.when'), FormLines(Text({}, t('rules.onMove')), FormLine(t('rules.fromStep'), f.leaving.element), FormLine(t('rules.toStep'), f.reaching.element)));

/** The Then part of a mailbox rule: what becomes of its emails, in the mailbox. */
export const moveThen = (f: MoveFields): Child => FormSection(t('rules.thenInMailbox'), FormLines(FormLine(t('rules.itsEmails'), f.asks.element)));

/** What a mailbox rule says as written: steps only where it names some; it gives the conversation nothing. */
export function moveWritten(f: MoveFields): Pick<SortingLineGiven, 'on' | 'standingIn' | 'reaching' | 'asks' | 'gives'> {
  const [leaving, reaching] = [f.leaving.values() as StepNamed[], f.reaching.values() as StepNamed[]];
  return { on: 'move', ...(leaving.length ? { standingIn: leaving } : {}), ...(reaching.length ? { reaching } : {}), asks: f.asks.values() as MailboxAsk[], gives: {} };
}
