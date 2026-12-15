// The fields of a sorting line (decisions 0071, 0081), on its page and in the dialog an email opens: who it speaks of, an
// address, everyone at a domain or the addresses at a domain that a pattern says; the mailbox it holds for; the step the
// conversations it speaks of go to, or none, where they stay to sort; and also a value of the organisation's own attributes, given
// one at a time (ValuePairs): an attribute, then its value, again; only the pairs given are shown.

import { STATUS } from '../../shared/attribute.ts';
import type { Attribute } from '../../shared/attribute.ts';
import type { Mailbox } from '../../shared/mailbox.ts';
import { domainOf, kindOfPattern } from '../../shared/rule.ts';
import type { Gives, PatternKind, SortingLineGiven } from '../../shared/rule.ts';
import { STEPS, givenByRule } from '../../shared/workflow.ts';
import { t } from '../i18n.ts';
import { isAdmin, session } from '../session.ts';
import { attributeName } from './attribute-names.ts';
import { chipOf } from './attribute-values.ts';
import { nameOfStep } from './marks.ts';
import { Input, Select } from '../ui/atoms/input.ts';
import type { Child } from '../ui/dom.ts';
import { Field } from '../ui/molecules/field.ts';
import { ValuePairs } from '../ui/molecules/value-pairs.ts';
import type { ValuePairsHandle } from '../ui/molecules/value-pairs.ts';

const KINDS: PatternKind[] = ['address', 'domain', 'glob'];
const KIND_LABEL: Record<PatternKind, string> = { address: 'rules.kindAddress', domain: 'rules.kindDomain', glob: 'rules.kindGlob' };
const KIND_PLACEHOLDER: Record<PatternKind, string> = { address: 'ann@client.example', domain: 'client.example', glob: 'no-reply*@client.example' };

/** What the fields start from: a line kept, or what an email says of its sender; what it gives, and none of it for a new one. */
export interface LineStart {
  pattern: string;
  /** None: every mailbox; not said: the first the member may choose. */
  mailbox?: number | null;
  gives: Gives;
}

export interface SenderFields {
  kind: HTMLSelectElement;
  who: HTMLInputElement;
  mailbox: HTMLSelectElement;
  goes: HTMLSelectElement;
  /** The values it also gives, of the organisation's own attributes, one per attribute. */
  also: ValuePairsHandle;
}

/** What the member types for a line: a domain without its `@`, the rest as it is kept. */
const typed = (start: LineStart | null): string => (start && kindOfPattern(start.pattern) === 'domain' ? (domainOf(start.pattern) ?? '') : (start?.pattern ?? ''));

/** The mailboxes a line may hold for: every one, for an administrator, then those the member may use. */
const mailboxChoices = (mailboxes: Mailbox[], start: LineStart | null) => [
  ...(isAdmin() ? [{ value: '', label: t('rules.everyMailbox'), selected: start?.mailbox === null }] : []),
  ...mailboxes.map((mailbox) => ({ value: String(mailbox.id), label: mailbox.email, selected: start?.mailbox === mailbox.id })),
];

/** The steps a line may give: any but the one where a thread starts; or none, and what it speaks of stays to sort. */
const stepChoices = (start: LineStart | null) => [
  { value: '', label: t('rules.staysToSort'), selected: !start?.gives.status },
  ...STEPS.filter(({ key }) => givenByRule(key)).map(({ key }) => ({ value: key, label: nameOfStep(key), selected: start?.gives.status === key })),
];


/** The attributes a line may give a value of: the organisation's own. */
const ownAttributes = (): Attribute[] => session.attributes.filter((attribute) => attribute.key !== STATUS);

export function senderFields(start: LineStart | null, mailboxes: Mailbox[]): SenderFields {
  const kind = Select(KINDS.map((k) => ({ value: k, label: t(KIND_LABEL[k]), selected: (start ? kindOfPattern(start.pattern) : 'address') === k })));
  const who = Input({ required: true, maxLength: 200, value: typed(start), placeholder: KIND_PLACEHOLDER[kind.value as PatternKind] });
  kind.addEventListener('change', () => (who.placeholder = KIND_PLACEHOLDER[kind.value as PatternKind]));
  return { kind, who, mailbox: Select(mailboxChoices(mailboxes, start)), goes: Select(stepChoices(start)), also: alsoGiven(start) };
}

/** The values a line also gives: those it gives already are there, the other attributes wait behind Add a value. */
const alsoGiven = (start: LineStart | null): ValuePairsHandle => ValuePairs({
  attributes: ownAttributes().map((attribute) => ({ key: attribute.key, name: attributeName(attribute), values: attribute.values.map((value) => ({ key: value.key, chip: () => chipOf(attribute, value) })) })),
  given: start?.gives ?? {},
  words: { add: t('attributes.addPair'), find: t('attributes.findAttribute'), back: t('attributes.backToAttributes'), remove: (name) => t('attributes.removePair', { name }) },
});

/** The fields, under their labels: who, where, then what the line gives. */
export const senderFieldsShown = (f: SenderFields): Child[] => [
  Field(t('rules.who'), f.kind), Field(null, f.who, { hint: t('rules.whoHint') }), Field(t('rules.mailbox'), f.mailbox), Field(t('rules.given'), f.goes),
  Field(t('rules.andAlso'), f.also.element, { group: true }),
];

/** The line as written: a domain gets its `@`, whatever was typed before it; a step left blank, or an attribute not in the list, is not given. The server says whether the pattern is one, and whether it gives something. */
export function written(f: SenderFields): SortingLineGiven {
  const who = f.who.value.trim();
  const pattern = f.kind.value === 'domain' ? `@${who.replace(/^.*@/, '')}` : who;
  const chosen = [[STATUS, f.goes.value], ...Object.entries(f.also.values())].filter(([, value]) => value !== '');
  return { pattern, ...(f.mailbox.value ? { mailbox: Number(f.mailbox.value) } : {}), gives: Object.fromEntries(chosen) as Gives };
}
