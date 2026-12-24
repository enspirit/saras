// The fields of a rule (decisions 0071, 0081, 0089), on its page and in the dialog an email opens, in three parts read in order
// (decision 0097). When: what the rule answers, which its dialog keeps (decision 0126): a conversation that starts; one somebody
// writes in again, with the steps it stands in; or one that rests in a step for some days (decision 0099), with its steps and days. Only if: the conditions it has, and only those
// (line-conditions.ts), with those only a rest has (line-having.ts). Then, in saras: the step its conversations go to, or none, and values of the organisation's own
// attributes, one at a time (ValuePairs); and, of a conversation that starts, an address its first email is forwarded to (decision 0154). A case of the mailbox (decision 0100) has the first two parts and no third, which its
// dialog is named after: where the conversation stands, and for how long at least, in days or hours, or any time. Every line of the parts is a FormLine.

import { STATUS } from '../../shared/attribute.ts';
import type { Attribute, AttributeValue } from '../../shared/attribute.ts';
import type { Mailbox } from '../../shared/mailbox.ts';
import type { Gives, Having, LineEvent, MailboxEffect, SortingLineGiven, StepNamed } from '../../shared/rule.ts';
import { STEPS, givenByRule } from '../../shared/workflow.ts';
import { t } from '../i18n.ts';
import { session } from '../session.ts';
import { attributeName } from './attribute-names.ts';
import { chipOf } from './attribute-values.ts';
import { canAddTo, valueTyped } from './new-value.ts';
import { daysOf, delayWritten, unitOf } from './case-delay.ts';
import { conditionsWritten, filesCondition, lineConditions } from './line-conditions.ts';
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
import type { PairAttribute, ValuePairsHandle } from '../ui/molecules/value-pairs.ts';

/** What the fields start from: a line kept, or what an email says of its sender; what it gives, and none of it for a new one. */
export interface LineStart {
  /** None: anyone. */
  pattern: string | null;
  /** Words of the subject; none: any subject. */
  subject?: string | null;
  /** Who the email was sent to, in To or Cc; none: whoever it was sent to. */
  sentTo?: string | null;
  /** Whether it speaks of newsletters only. */
  newsletter?: boolean;
  /** Whether it speaks only of what a machine sent. */
  machine?: boolean;
  /** Whether it speaks only of what a person wrote. */
  person?: boolean;
  /** Of a conversation that starts, whether it speaks only of an email with a file, and the address it forwards that email to. */
  files?: boolean;
  forwardTo?: string | null;
  /** What it answers; not said: a conversation that starts. */
  on?: LineEvent;
  /** Of a line on a rest, and of a case, the steps its conversation stands in. */
  standingIn?: StepNamed[] | null;
  /** Of a line on a stay, for how many days; of a case, for how many at least, or any time. */
  afterDays?: number | null;
  /** Of a case, for how many hours at least instead. */
  afterHours?: number | null;
  /** Of a case, what becomes of the emails in their mailbox. A sorting rule has none. */
  effect?: MailboxEffect | null;
  having?: Having | null;
  /** None: every mailbox; not said: the first the member may choose. */
  mailbox?: number | null;
  gives: Gives;
}

export interface LineFields {
  /** What it answers, which the dialog keeps. */
  on: { value: LineEvent };
  when: HTMLElement;
  standing: ValuePickerHandle;
  days: HTMLInputElement;
  /** Of a case, whether its days are days or hours. */
  unit: HTMLSelectElement;
  /** The conditions, and those only a rest or a case has. */
  conditions: LineConditions;
  more: More | null;
  goes: HTMLSelectElement;
  /** The values it also gives, of the organisation's own attributes, one per attribute. */
  also: ValuePairsHandle;
  /** Of a conversation that starts, the address its first email is forwarded to: none, left blank. */
  forward: HTMLInputElement;
  /** Of a case: what becomes of the emails. None, for a sorting rule. */
  effect: MailboxEffect | null;
}

/** The fields a line is written from: all but how the When part is shown. */
type Written = Omit<LineFields, 'when'>;

/** How a line is named: who it speaks of, who the email was sent to, then the words of its subject, as the line says them. */
export const lineName = ({ pattern, subject, sentTo, newsletter, machine, person }: { pattern: string | null; subject?: string | null; sentTo?: string | null; newsletter?: boolean; machine?: boolean; person?: boolean }): string =>
  [pattern, sentTo ? t('rules.emailsTo', { address: sentTo }) : null, subject || null, newsletter ? t('rules.newsletters') : null, machine ? t('rules.machine') : null, person ? t('rules.person') : null].filter(Boolean).join(' · ');

/** The steps a line may give: of a conversation that starts, any but the one where it starts, or none, and it stays to sort; of a rest, any, or none, and it stays where it is. */
function stepsGiven(goes: HTMLSelectElement, on: LineEvent, chosen: string): void {
  const choices = [{ value: '', label: t(on === 'start' ? 'rules.staysToSort' : 'rules.staysWhereItIs') }, ...STEPS.filter(({ key }) => on !== 'start' || givenByRule(key)).map(({ key }) => ({ value: key, label: nameOfStep(key) }))];
  goes.replaceChildren(...choices.map(({ value, label }) => new Option(label, value, false, value === chosen)));
}

/** The steps a conversation stands in, by name, then every step of a kind; for a new line, where a conversation ends: Solved and Archived. */
const standingPicker = (start: LineStart): ValuePickerHandle => ValuePicker({
  options: stepChoices(), picked: start.standingIn ?? ['closed', 'dropped'],
  addLabel: t('boards.orValue'), removeLabel: (label) => t('boards.removeValue', { label }),
});

type WhenPart = { element: HTMLElement };

/** The first part of a case: where the conversation stands, and for how many days at least; no day written, any time. */
const standsPart = (f: Pick<LineFields, 'standing' | 'days' | 'unit'>): WhenPart => ({
  element: FormSection(t('rules.theConversation'), FormLines(FormLine(t('rules.standsIn'), f.standing.element), FormLine(t('rules.forAtLeast'), [f.days, f.unit, Muted(t('rules.orNone'))]))),
});

/** The When part: a conversation that starts, said; one somebody writes in, the steps it stands in; one that rests, those and for how many days. */
function whenPart(f: Pick<LineFields, 'on' | 'standing' | 'days' | 'unit'>): WhenPart {
  if (f.on.value === 'in') return standsPart(f);
  if (f.on.value === 'start') return { element: FormSection(t('rules.when'), FormLines(FormLine(t('rules.when'), Muted(t('rules.onStart'))))) };
  if (f.on.value === 'write') return { element: FormSection(t('rules.when'), FormLines(FormLine(t('rules.writesIn'), f.standing.element))) };
  return { element: FormSection(t('rules.when'), FormLines(FormLine(t('rules.staysIn'), f.standing.element), FormLine(t('rules.forDays'), [f.days, Muted(t('rules.days'))]))) };
}

/** The attributes a line may give a value of, or ask one of: the organisation's own. */
const ownAttributes = (): Attribute[] => session.attributes.filter((attribute) => attribute.key !== STATUS);

/** An attribute a line may give a value of; an administrator types there a value it has not yet, which is the attribute's at once, whether the line is saved or not. */
function pairOf(attribute: Attribute): PairAttribute {
  const shown = (value: AttributeValue) => ({ key: value.key, chip: () => chipOf(attribute, value) });
  return { key: attribute.key, name: attributeName(attribute), values: attribute.values.map(shown), add: canAddTo(attribute) ? async (typed) => shown(await valueTyped(attribute, typed)) : undefined };
}

/** The values a line also gives: those it gives already are there, the other attributes wait behind Add a value. */
const alsoGiven = (start: LineStart): ValuePairsHandle => ValuePairs({
  attributes: ownAttributes().map(pairOf),
  given: start.gives, layout: 'vertical',
  words: { add: t('attributes.addPair'), find: t('attributes.findAttribute'), back: t('attributes.backToAttributes'), addValue: t('attributes.addValue'), remove: (name) => t('attributes.removePair', { name }) },
});

/** The conditions of a rule on this event, from what it starts with: those of every rule, and those only a rest or a case has; a conversation that starts needs one. */
function conditionsOn(on: LineEvent, start: LineStart, mailboxes: Mailbox[]): Pick<LineFields, 'conditions' | 'more'> {
  const more = moreOf(on, start, ownAttributes());
  const files = on === 'start' ? { conditions: [filesCondition()], present: start.files ? ['files'] : [] } : { conditions: [], present: [] };
  const shown = { conditions: [...files.conditions, ...(more ? moreConditions(more) : [])], present: [...files.present, ...(more ? morePresent(more) : [])], emptyText: t(on === 'start' ? 'rules.noCondition' : 'rules.noConditionAny') };
  return { more, conditions: lineConditions(start, mailboxes, shown) };
}

export function lineFields(start: LineStart, mailboxes: Mailbox[]): LineFields {
  const on = { value: start.on ?? 'start' };
  const days = daysOf(start);
  const f: Written = { on, days, unit: unitOf(start, days), standing: standingPicker(start), goes: Select([], { 'aria-label': t('rules.given') }), also: alsoGiven(start), forward: forwardInput(start), effect: start.effect ?? null, ...conditionsOn(on.value, start, mailboxes) };
  stepsGiven(f.goes, on.value, start.gives.status ?? '');
  return Object.assign(f, { when: whenPart(f).element });
}

/** The address a rule forwards to, as the member types it. */
const forwardInput = (start: LineStart): HTMLInputElement => Input({ type: 'email', maxLength: 320, value: start.forwardTo ?? '', placeholder: t('rules.forwardToPlaceholder'), 'aria-label': t('rules.forwardTo') });

/** The parts, in the order they are read: when, only if, and, of a sorting rule, then; and, of a conversation that starts, the forward. */
export const lineFieldsShown = (f: LineFields): Child[] => [
  f.when,
  FormSection(t('rules.onlyIf'), f.conditions.list.element),
  !f.effect && FormSection(t('rules.thenInProduct'), FormLines(FormLine(t('rules.given'), f.goes, { end: null }), f.also.element)),
  f.on.value === 'start' && FormSection(t('rules.thenForward'), FormLines(FormLine(t('rules.forwardTo'), f.forward, { end: null }), FormLine('', Muted(t('rules.forwardHow')), { end: null }))),
];

/** What it answers, as written: nothing of a conversation that starts; the steps of the others; the days of a rest, and of a case that says some. */
function answersWritten(f: Written): Pick<SortingLineGiven, 'on' | 'standingIn' | 'afterDays' | 'afterHours' | 'effect'> {
  const [on, days] = [f.on.value, f.days.value.trim()];
  if (on === 'start') return {};
  const standing = { on, standingIn: f.standing.values() as StepNamed[] };
  if (on === 'in') return { ...standing, effect: f.effect ?? undefined, ...delayWritten(days, f.unit) };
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
  const forwardTo = f.on.value === 'start' ? f.forward.value.trim() : '';
  return { ...said, ...(forwardTo ? { forwardTo } : {}), gives: Object.fromEntries(chosen) as Gives };
}
