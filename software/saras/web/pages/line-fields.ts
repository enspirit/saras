// The fields of a rule (decisions 0071, 0081, 0089), on its page and in the dialog an email opens, in three parts read in order
// (decision 0097). When: what it answers; a sorting rule, a conversation that starts, a reply of theirs, or a conversation that stays
// in a step for some days (decisions 0096, 0099); a mailbox rule, one that moves or that stays (decision 0098); with the steps of a
// reply or of a stay, and the days. Only if: the conditions it has, and only those (line-conditions.ts), which are made anew when
// what it answers changes, since a move and a stay have conditions of their own (mailbox-line-fields.ts). Then: of a sorting rule,
// in saras, the step its conversations go to, or none, and values of the organisation's own attributes, one at a time (ValuePairs);
// of a mailbox rule, in the mailbox, what becomes of its emails. Every line of the three parts is a FormLine.

import { STATUS } from '../../shared/attribute.ts';
import type { Attribute } from '../../shared/attribute.ts';
import type { Mailbox } from '../../shared/mailbox.ts';
import { MOST_DAYS, inTheMailbox } from '../../shared/rule.ts';
import type { Gives, Having, LineEvent, MailboxAsk, SortingLineGiven, StepNamed } from '../../shared/rule.ts';
import { STEPS, givenByRule } from '../../shared/workflow.ts';
import { t } from '../i18n.ts';
import { session } from '../session.ts';
import { attributeName } from './attribute-names.ts';
import { chipOf } from './attribute-values.ts';
import { conditionsWritten, lineConditions } from './line-conditions.ts';
import type { LineConditions } from './line-conditions.ts';
import { asksPicker, asksThen, moreConditions, moreOf, morePresent, moreWritten, stepChoices } from './mailbox-line-fields.ts';
import type { More } from './mailbox-line-fields.ts';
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
  /** Of a line on a reply or on a stay, the steps its conversation stands in; of one on a move, those it leaves. */
  standingIn?: StepNamed[] | null;
  /** Of a line on a move, the steps a conversation reaches. */
  reaching?: StepNamed[] | null;
  /** Of a line on a stay, for how many days. */
  afterDays?: number | null;
  /** Of a mailbox rule, what it asks of the mailbox: nothing yet, for a new one. A sorting rule has none. */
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
  days: HTMLInputElement;
  /** The conditions, and those only a move or a stay has: both made anew when what it answers changes. */
  conditions: LineConditions;
  more: More | null;
  goes: HTMLSelectElement;
  /** The values it also gives, of the organisation's own attributes, one per attribute. */
  also: ValuePairsHandle;
  /** Of a mailbox rule: what it asks. None, for a sorting rule. */
  asks: ValuePickerHandle | null;
}

/** The fields a line is written from: all but how the When part is shown. */
type Written = Omit<LineFields, 'when'>;

/** How a line is named: who it speaks of, then the words of its subject, between quotes. */
export const lineName = ({ pattern, subject, newsletter }: { pattern: string | null; subject?: string | null; newsletter?: boolean }): string =>
  [pattern, subject ? t('rules.quoted', { subject }) : null, newsletter ? t('rules.newsletters') : null].filter(Boolean).join(' · ');

/** The steps a line may give: of a conversation that starts, any but the one where it starts, or none, and it stays to sort; of a reply or a stay, any, or none, and it stays where it is. */
function stepsGiven(goes: HTMLSelectElement, on: LineEvent, chosen: string): void {
  const choices = [{ value: '', label: t(on === 'start' ? 'rules.staysToSort' : 'rules.staysWhereItIs') }, ...STEPS.filter(({ key }) => on !== 'start' || givenByRule(key)).map(({ key }) => ({ value: key, label: nameOfStep(key) }))];
  goes.replaceChildren(...choices.map(({ value, label }) => new Option(label, value, false, value === chosen)));
}

/** The steps a conversation stands in, of a reply or of a stay, by name, then every step of a kind; for a new line, where a conversation ends: Solved and Archived, or Archived of a mailbox rule. */
const standingPicker = (start: LineStart): ValuePickerHandle => ValuePicker({
  options: stepChoices(),
  picked: (start.on !== 'move' && start.standingIn) || (inTheMailbox(start) ? ['ignored'] : ['none', 'ignored']),
  addLabel: t('boards.orValue'), removeLabel: (label) => t('boards.removeValue', { label }),
});

/** What a rule may answer: a sorting rule, a conversation that starts, a reply, a stay; a mailbox rule, a move or a stay. */
const eventsOf = (start: LineStart): LineEvent[] => (inTheMailbox(start) ? ['move', 'stay'] : ['start', 'reply', 'stay']);
const EVENT_LABEL: Record<LineEvent, string> = { start: 'rules.onStart', reply: 'rules.onReply', move: 'rules.onMove', stay: 'rules.onStay' };

/** The When part: what the rule answers; for a reply and a stay, the steps its conversation stands in; for a stay, the days. */
function whenPart(f: Pick<LineFields, 'on' | 'standing' | 'days'>, events: LineEvent[], changed: () => void): { element: HTMLElement; shown: () => void } {
  const choice = SegmentedChoice(events.map((value) => ({ value, label: t(EVENT_LABEL[value]) })), {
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

/** The conditions of a rule on this event, from what it starts with: those of every rule, and those only a move or a stay has. */
function conditionsOn(on: LineEvent, start: LineStart, mailboxes: Mailbox[]): Pick<LineFields, 'conditions' | 'more'> {
  const more = moreOf(on, start, ownAttributes());
  const emptyText = on === 'move' ? t('rules.noConditionMove') : on === 'start' ? undefined : t('rules.noConditionAny');
  return { more, conditions: lineConditions(start, mailboxes, { conditions: more ? moreConditions(more) : [], present: more ? morePresent(start, more) : [], emptyText }) };
}

/** What is written now, as what fields start from: the conditions are made anew from it when what the rule answers changes, without the steps of what it answered, nor a sender left blank. */
const asStart = (now: SortingLineGiven): LineStart => ({ ...now, pattern: now.pattern && now.pattern !== '@' ? now.pattern : null, subject: now.subject ?? null, having: now.having ?? null, standingIn: null, reaching: null });

export function lineFields(start: LineStart, mailboxes: Mailbox[]): LineFields {
  const on = { value: start.on ?? 'start' };
  const days = Input({ type: 'number', min: 1, max: MOST_DAYS, step: 1, value: start.afterDays ?? 7, 'aria-label': t('rules.forDays') });
  const f: Written = { on, days, standing: standingPicker(start), goes: Select([], { 'aria-label': t('rules.given') }), also: alsoGiven(start), asks: inTheMailbox(start) ? asksPicker(start.asks) : null, ...conditionsOn(on.value, start, mailboxes) };
  const when = whenPart(f, eventsOf(start), () => {
    const was = f.conditions.list.element;
    Object.assign(f, conditionsOn(on.value, asStart(written(f)), mailboxes));
    was.replaceWith(f.conditions.list.element);
    (stepsGiven(f.goes, on.value, f.goes.value), when.shown());
  });
  stepsGiven(f.goes, on.value, start.gives.status ?? '');
  return Object.assign(f, { when: when.element });
}

/** The three parts, in the order they are read: when, only if, then. */
export const lineFieldsShown = (f: LineFields): Child[] => [
  f.when,
  FormSection(t('rules.onlyIf'), f.conditions.list.element),
  f.asks ? asksThen(f.asks) : FormSection(t('rules.thenInSaras'), FormLines(FormLine(t('rules.given'), f.goes, { end: null }), f.also.element)),
];

/** What it answers, as written: nothing of a conversation that starts; the steps of a reply and of a stay; the days of a stay. */
function answersWritten(f: Written): Pick<SortingLineGiven, 'on' | 'standingIn' | 'afterDays'> {
  const on = f.on.value;
  if (on === 'start' || on === 'move') return on === 'move' ? { on } : {};
  return { on, standingIn: f.standing.values() as StepNamed[], ...(on === 'stay' ? { afterDays: Number(f.days.value) } : {}) };
}

/**
 * The line as written: the conditions there; a step left blank, or an attribute not in the list, is not given; a mailbox rule gives
 * nothing, and asks. The server says whether the pattern is one, whether a line speaks of something, and whether it gives or asks something.
 */
export function written(f: Written): SortingLineGiven {
  const said = { ...conditionsWritten(f.conditions), ...answersWritten(f), ...(f.more ? moreWritten(f.more, f.conditions.list.present()) : {}) };
  if (f.asks) return { ...said, asks: f.asks.values() as MailboxAsk[], gives: {} };
  const chosen = [[STATUS, f.goes.value], ...Object.entries(f.also.values())].filter(([, value]) => value !== '');
  return { ...said, gives: Object.fromEntries(chosen) as Gives };
}
