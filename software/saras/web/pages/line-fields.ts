// The fields of a sorting line (decisions 0071, 0081, 0089), on its page and in the dialog an email opens, in three parts read in order
// (decision 0097). When: a conversation starts, or they reply in a conversation that stands in the steps it names (decision 0096).
// Only if: the conditions it has, and only those (line-conditions.ts). Then: the step the conversations it speaks of go to, or none,
// where they stay; and a value of the organisation's own attributes, given one at a time (ValuePairs). Every line of the three parts is a
// FormLine: a name, a control, what takes the line away, in the same three columns. A mailbox rule is written in the same dialog
// (decision 0098): its When is a move and its Then acts in the mailbox (mailbox-line-fields.ts); its conditions are the same.

import { STATUS } from '../../shared/attribute.ts';
import type { Attribute } from '../../shared/attribute.ts';
import type { Mailbox } from '../../shared/mailbox.ts';
import type { Gives, Having, LineEvent, MailboxAsk, SortingLineGiven, StepNamed } from '../../shared/rule.ts';
import { STEPS, givenByRule } from '../../shared/workflow.ts';
import { t } from '../i18n.ts';
import { session } from '../session.ts';
import { attributeName } from './attribute-names.ts';
import { chipOf } from './attribute-values.ts';
import { conditionsWritten, lineConditions } from './line-conditions.ts';
import type { LineConditions } from './line-conditions.ts';
import { moveConditions, moveFields, movePresent, moveThen, moveWhen, moveWritten, stepChoices } from './mailbox-line-fields.ts';
import type { MoveFields } from './mailbox-line-fields.ts';
import { nameOfStep } from './marks.ts';
import { Select } from '../ui/atoms/input.ts';
import type { Child } from '../ui/dom.ts';
import { ValuePicker } from '../ui/molecules/condition-list.ts';
import type { ValuePickerHandle } from '../ui/molecules/condition-list.ts';
import { Actions, FormLine, FormLines, FormSection } from '../ui/molecules/form.ts';
import { SegmentedChoice } from '../ui/molecules/segmented.ts';
import { ValuePairs } from '../ui/molecules/value-pairs.ts';
import type { ValuePairsHandle } from '../ui/molecules/value-pairs.ts';

/** What the fields start from: a line kept, or what an email says of its sender; what it gives, and none of it for a new one. */
export interface LineStart {
  /** None: anyone. */
  pattern: string | null;
  /** Words of the subject; none: any subject. */
  subject?: string | null;
  /** Whether it speaks of newsletters only. */
  newsletter?: boolean;
  /** What it answers; not said: a conversation that starts. */
  on?: LineEvent;
  /** Of a line on a reply, the steps its conversation stands in; of a mailbox rule, those it leaves. */
  standingIn?: StepNamed[] | null;
  /** Of a mailbox rule, the steps a conversation reaches, and what it asks of the mailbox. */
  reaching?: StepNamed[] | null;
  asks?: MailboxAsk[] | null;
  having?: Having | null;
  /** None: every mailbox; not said: the first the member may choose. */
  mailbox?: number | null;
  gives: Gives;
}

export interface LineFields {
  /** What it answers, as the When part says it now. */
  on: { value: LineEvent };
  when: HTMLElement;
  standing: ValuePickerHandle;
  conditions: LineConditions;
  goes: HTMLSelectElement;
  /** The values it also gives, of the organisation's own attributes, one per attribute. */
  also: ValuePairsHandle;
  /** Of a mailbox rule: the steps it leaves and reaches, and what it asks. None, for a sorting rule. */
  move: MoveFields | null;
}

/** How a line is named: who it speaks of, then the words of its subject, between quotes. */
export const lineName = ({ pattern, subject, newsletter }: { pattern: string | null; subject?: string | null; newsletter?: boolean }): string =>
  [pattern, subject ? t('rules.quoted', { subject }) : null, newsletter ? t('rules.newsletters') : null].filter(Boolean).join(' · ');

/** The steps a line may give: of a conversation that starts, any but the one where it starts, or none, and it stays to sort; of a reply, any, or none, and it stays where it is. */
function stepsGiven(goes: HTMLSelectElement, on: LineEvent, chosen: string): void {
  const choices = [{ value: '', label: t(on === 'reply' ? 'rules.staysWhereItIs' : 'rules.staysToSort') }, ...STEPS.filter(({ key }) => on === 'reply' || givenByRule(key)).map(({ key }) => ({ value: key, label: nameOfStep(key) }))];
  goes.replaceChildren(...choices.map(({ value, label }) => new Option(label, value, false, value === chosen)));
}

/** The steps a reply's conversation may stand in, by name, then every step of a kind; Solved and Archived, for a new line. */
const standingPicker = (start: LineStart): ValuePickerHandle => ValuePicker({
  options: stepChoices(),
  picked: start.standingIn ?? ['none', 'ignored'],
  addLabel: t('boards.orValue'), removeLabel: (label) => t('boards.removeValue', { label }),
});

/** The When part: a conversation starts, or they reply; and, for a reply, the steps its conversation stands in. */
function whenPart(on: { value: LineEvent }, standing: ValuePickerHandle, changed: () => void): { element: HTMLElement; shown: () => void } {
  const choice = SegmentedChoice([{ value: 'start', label: t('rules.onStart') }, { value: 'reply', label: t('rules.onReply') }], {
    label: t('rules.when'), onChoose: (value) => ((on.value = value as LineEvent), choice.press(value), changed()),
  });
  choice.press(on.value);
  const inSteps = FormLine(t('rules.standingIn'), standing.element);
  const shown = (): void => void (inSteps.hidden = on.value !== 'reply');
  shown();
  return { element: FormSection(t('rules.when'), FormLines(Actions(choice.element), inSteps)), shown };
}

/** The attributes a line may give a value of: the organisation's own. */
const ownAttributes = (): Attribute[] => session.attributes.filter((attribute) => attribute.key !== STATUS);

/** The values a line also gives: those it gives already are there, the other attributes wait behind Add a value. */
const alsoGiven = (start: LineStart): ValuePairsHandle => ValuePairs({
  attributes: ownAttributes().map((attribute) => ({ key: attribute.key, name: attributeName(attribute), values: attribute.values.map((value) => ({ key: value.key, chip: () => chipOf(attribute, value) })) })),
  given: start.gives, layout: 'vertical',
  words: { add: t('attributes.addPair'), find: t('attributes.findAttribute'), back: t('attributes.backToAttributes'), remove: (name) => t('attributes.removePair', { name }) },
});

export function lineFields(start: LineStart, mailboxes: Mailbox[]): LineFields {
  const on = { value: start.on ?? 'start' };
  const [goes, standing] = [Select([], { 'aria-label': t('rules.given') }), standingPicker(start)];
  const when = whenPart(on, standing, () => (stepsGiven(goes, on.value, goes.value), when.shown()));
  stepsGiven(goes, on.value, start.gives.status ?? '');
  const move = on.value === 'move' ? moveFields(start, ownAttributes()) : null;
  const conditions = lineConditions(start, mailboxes, move ? { conditions: moveConditions(move), present: movePresent(start, move), emptyText: t('rules.noConditionMove') } : undefined);
  return { on, when: move ? moveWhen() : when.element, standing, conditions, goes, also: alsoGiven(start), move };
}

/** The three parts, in the order they are read: when, only if, then. */
export const lineFieldsShown = (f: LineFields): Child[] => [
  f.when,
  FormSection(t('rules.onlyIf'), f.conditions.list.element),
  f.move ? moveThen(f.move) : FormSection(t('rules.thenInSaras'), FormLines(FormLine(t('rules.given'), f.goes, { end: null }), f.also.element)),
];

/**
 * The line as written: the conditions there; a step left blank, or an attribute not in the list, is not given. The server says whether
 * the pattern is one, whether a line on a conversation that starts speaks of something, and whether it gives something.
 */
export function written(f: LineFields): SortingLineGiven {
  if (f.move) return { ...conditionsWritten(f.conditions), ...moveWritten(f.move, f.conditions.list.present()) };
  const chosen = [[STATUS, f.goes.value], ...Object.entries(f.also.values())].filter(([, value]) => value !== '');
  const answers = f.on.value === 'reply' ? { on: 'reply' as const, standingIn: f.standing.values() as StepNamed[] } : {};
  return { ...conditionsWritten(f.conditions), ...answers, gives: Object.fromEntries(chosen) as Gives };
}
