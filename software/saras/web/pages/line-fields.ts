// The fields of a rule (decisions 0071, 0081, 0089), on its page and in the dialog an email opens, in three parts read in order
// (decision 0097). When: what a sorting rule answers, any email of theirs, a conversation that starts, a reply of theirs, or a
// conversation that stays in a step for some days (decisions 0103, 0096, 0099), with the steps of a reply or of a stay, and the days. Only if: the conditions it has,
// and only those (line-conditions.ts), which are made anew when what it answers changes, since a stay has conditions of its own
// (line-having.ts). Then, in saras: the step its conversations go to, or none, and values of the organisation's own
// attributes, one at a time (ValuePairs). A case of the mailbox (decision 0100) has the first two parts and no third, which its
// dialog is named after: where the conversation stands, and for how long at least, or any time. Every line of the parts is a FormLine.

import { STATUS } from '../../shared/attribute.ts';
import type { Attribute } from '../../shared/attribute.ts';
import type { Mailbox } from '../../shared/mailbox.ts';
import { MOST_DAYS, familyOf, inTheMailbox } from '../../shared/rule.ts';
import type { Gives, Having, LineEvent, MailboxEffect, RuleFamily, SortingLineGiven, StepNamed } from '../../shared/rule.ts';
import { STEPS, givenByRule } from '../../shared/workflow.ts';
import { t } from '../i18n.ts';
import { session } from '../session.ts';
import { attributeName } from './attribute-names.ts';
import { chipOf } from './attribute-values.ts';
import { conditionsWritten, lineConditions } from './line-conditions.ts';
import type { LineConditions } from './line-conditions.ts';
import { moreConditions, moreOf, morePresent, moreWritten, stepChoices } from './line-having.ts';
import type { More } from './line-having.ts';
import { nameOfStep } from './marks.ts';
import { Input, Select } from '../ui/atoms/input.ts';
import { Muted } from '../ui/atoms/text.ts';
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
  /** Of a line on a reply or on a stay, and of a case, the steps its conversation stands in. */
  standingIn?: StepNamed[] | null;
  /** Of a line on a stay, for how many days; of a case, for how many at least, or any time. */
  afterDays?: number | null;
  /** Of a case, what becomes of the emails in their mailbox. A sorting rule has none. */
  effect?: MailboxEffect | null;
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
  days: HTMLInputElement;
  /** The conditions, and those only a stay or a case has: both made anew when what it answers changes. */
  conditions: LineConditions;
  more: More | null;
  goes: HTMLSelectElement;
  /** The values it also gives, of the organisation's own attributes, one per attribute. */
  also: ValuePairsHandle;
  /** Of a case: what becomes of the emails. None, for a sorting rule. */
  effect: MailboxEffect | null;
  /** Of a rule, whether it names who wrote, which it keeps whatever it answers (decision 0102); none, of a case. */
  family: RuleFamily | null;
}

/** The fields a line is written from: all but how the When part is shown. */
type Written = Omit<LineFields, 'when'>;

/** How a line is named: who it speaks of, then the words of its subject, between quotes. */
export const lineName = ({ pattern, subject, newsletter }: { pattern: string | null; subject?: string | null; newsletter?: boolean }): string =>
  [pattern, subject ? t('rules.quoted', { subject }) : null, newsletter ? t('rules.newsletters') : null].filter(Boolean).join(' · ');

/** The steps a line may give: of a conversation that starts, any but the one where it starts, or none, and it stays to sort; of any email, a reply or a stay, any, or none, and it stays where it is. */
function stepsGiven(goes: HTMLSelectElement, on: LineEvent, chosen: string): void {
  const choices = [{ value: '', label: t(on === 'start' ? 'rules.staysToSort' : 'rules.staysWhereItIs') }, ...STEPS.filter(({ key }) => on !== 'start' || givenByRule(key)).map(({ key }) => ({ value: key, label: nameOfStep(key) }))];
  goes.replaceChildren(...choices.map(({ value, label }) => new Option(label, value, false, value === chosen)));
}

/** The steps a conversation stands in, by name, then every step of a kind; for a new line, where a conversation ends: Solved and Archived. */
const standingPicker = (start: LineStart): ValuePickerHandle => ValuePicker({
  options: stepChoices(), picked: start.standingIn ?? ['none', 'ignored'],
  addLabel: t('boards.orValue'), removeLabel: (label) => t('boards.removeValue', { label }),
});

/** What a sorting rule may answer. */
const EVENTS = ['email', 'start', 'reply', 'stay'] as const;
const EVENT_LABEL: Record<(typeof EVENTS)[number], string> = { email: 'rules.onEmail', start: 'rules.onStart', reply: 'rules.onReply', stay: 'rules.onStay' };

type WhenPart = { element: HTMLElement; shown: () => void };

/** The first part of a case: where the conversation stands, and for how many days at least; no day written, any time. */
const standsPart = (f: Pick<LineFields, 'standing' | 'days'>): WhenPart => ({
  element: FormSection(t('rules.theConversation'), FormLines(FormLine(t('rules.standsIn'), f.standing.element), FormLine(t('rules.forAtLeast'), [f.days, Muted(t('rules.daysOrNone'))]))),
  shown: () => {},
});

/** The When part: what the rule answers; for a reply and a stay, the steps its conversation stands in; for a stay, the days. */
function whenPart(f: Pick<LineFields, 'on' | 'standing' | 'days'>, changed: () => void): WhenPart {
  if (f.on.value === 'in') return standsPart(f);
  const choice = SegmentedChoice(EVENTS.map((value) => ({ value, label: t(EVENT_LABEL[value]) })), {
    label: t('rules.when'), onChoose: (value) => ((f.on.value = value as LineEvent), choice.press(value), changed()),
  });
  choice.press(f.on.value);
  const [inSteps, forDays] = [FormLine(t('rules.standingIn'), f.standing.element), FormLine(t('rules.forDays'), [f.days, Muted(t('rules.days'))])];
  const shown = (): void => ((inSteps.hidden = f.on.value !== 'reply' && f.on.value !== 'stay'), void (forDays.hidden = f.on.value !== 'stay'));
  shown();
  return { element: FormSection(t('rules.when'), FormLines(Actions(choice.element), inSteps, forDays)), shown };
}

/** The attributes a line may give a value of, or ask one of: the organisation's own. */
const ownAttributes = (): Attribute[] => session.attributes.filter((attribute) => attribute.key !== STATUS);

/** The values a line also gives: those it gives already are there, the other attributes wait behind Add a value. */
const alsoGiven = (start: LineStart): ValuePairsHandle => ValuePairs({
  attributes: ownAttributes().map((attribute) => ({ key: attribute.key, name: attributeName(attribute), values: attribute.values.map((value) => ({ key: value.key, chip: () => chipOf(attribute, value) })) })),
  given: start.gives, layout: 'vertical',
  words: { add: t('attributes.addPair'), find: t('attributes.findAttribute'), back: t('attributes.backToAttributes'), remove: (name) => t('attributes.removePair', { name }) },
});

/** What a list without a condition says: of a rule on a conversation that starts or on any email, that it needs one; of the others, that every conversation counts. */
const emptyOf = (on: LineEvent, family: RuleFamily | null): string => {
  const needsOne = on === 'start' || on === 'email';
  return family === 'sorting' ? t(needsOne ? 'rules.noConditionSorting' : 'rules.noConditionAnySorting') : t(needsOne ? 'rules.noCondition' : 'rules.noConditionAny');
};

/** The conditions of a rule on this event, from what it starts with: those of every rule of its family, and those only a stay or a case has. */
function conditionsOn(on: LineEvent, start: LineStart, mailboxes: Mailbox[], family: RuleFamily | null): Pick<LineFields, 'conditions' | 'more'> {
  const more = moreOf(on, start, ownAttributes());
  const shown = { conditions: more ? moreConditions(more) : [], present: more ? morePresent(more) : [], emptyText: emptyOf(on, family) };
  return { more, conditions: lineConditions(start, mailboxes, shown, family) };
}

/** What is written now, as what fields start from: the conditions are made anew from it when what the rule answers changes, without the steps of what it answered, nor a sender left blank, but of a sender rule. */
const asStart = (now: SortingLineGiven, family: RuleFamily | null): LineStart => ({
  ...now, pattern: family === 'sender' ? (now.pattern ?? '') : now.pattern && now.pattern !== '@' ? now.pattern : null, subject: now.subject ?? null, having: now.having ?? null, standingIn: null,
});

/** The days: of a stay, seven for a new one; of a case, none, which is any time. */
const daysOf = (start: LineStart): HTMLInputElement => (start.on === 'in'
  ? Input({ type: 'number', min: 1, max: MOST_DAYS, step: 1, value: start.afterDays ?? '', 'aria-label': t('rules.forAtLeast') })
  : Input({ type: 'number', min: 1, max: MOST_DAYS, step: 1, value: start.afterDays ?? 7, 'aria-label': t('rules.forDays') }));

export function lineFields(start: LineStart, mailboxes: Mailbox[]): LineFields {
  const [on, family] = [{ value: start.on ?? 'start' }, start.on === 'in' ? null : familyOf(start)];
  const f: Written = { on, family, days: daysOf(start), standing: standingPicker(start), goes: Select([], { 'aria-label': t('rules.given') }), also: alsoGiven(start), effect: start.effect ?? null, ...conditionsOn(on.value, start, mailboxes, family) };
  const when = whenPart(f, () => {
    const was = f.conditions.list.element;
    Object.assign(f, conditionsOn(on.value, asStart(written(f), family), mailboxes, family));
    was.replaceWith(f.conditions.list.element);
    (stepsGiven(f.goes, on.value, f.goes.value), when.shown());
  });
  stepsGiven(f.goes, on.value, start.gives.status ?? '');
  return Object.assign(f, { when: when.element });
}

/** The parts, in the order they are read: when, only if, and, of a sorting rule, then. */
export const lineFieldsShown = (f: LineFields): Child[] => [
  f.when,
  FormSection(t('rules.onlyIf'), f.conditions.list.element),
  !f.effect && FormSection(t('rules.thenInSaras'), FormLines(FormLine(t('rules.given'), f.goes, { end: null }), f.also.element)),
];

/** What it answers, as written: nothing of a conversation that starts; any email, without steps; the steps of the others; the days of a stay, and of a case that says some. */
function answersWritten(f: Written): Pick<SortingLineGiven, 'on' | 'standingIn' | 'afterDays' | 'effect'> {
  const [on, days] = [f.on.value, f.days.value.trim()];
  if (on === 'start') return {};
  if (on === 'email') return { on };
  const standing = { on, standingIn: f.standing.values() as StepNamed[] };
  if (on === 'in') return { ...standing, effect: f.effect ?? undefined, ...(days ? { afterDays: Number(days) } : {}) };
  return { ...standing, ...(on === 'stay' ? { afterDays: Number(days) } : {}) };
}

/**
 * The line as written: the conditions there; a step left blank, or an attribute not in the list, is not given; a case gives nothing.
 * The server says whether the pattern is one, whether a line speaks of something, and whether it gives something.
 */
export function written(f: Written): SortingLineGiven {
  const said = { ...conditionsWritten(f.conditions), ...answersWritten(f), ...(f.more ? moreWritten(f.more, f.conditions.list.present()) : {}) };
  if (f.effect) return { ...said, gives: {} };
  const chosen = [[STATUS, f.goes.value], ...Object.entries(f.also.values())].filter(([, value]) => value !== '');
  return { ...said, gives: Object.fromEntries(chosen) as Gives };
}
