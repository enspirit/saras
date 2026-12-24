// Pure: what a thread holds once a rule gave it what it gives, and once that is taken back (decisions 0071, 0077). A rule gives
// where the thread stands, and values of the other attributes; it never undoes a member's word: a value is given where the thread
// has none, or has one a rule gave, and says which rule gave it. Asked when a thread starts or applied now, it is the same.
import { STATUS } from '../../../../shared/attribute.ts';
import type { ValueOfEmail } from '../../../../shared/attribute.ts';
import type { Gives, RuleKind } from '../../../../shared/rule.ts';
import { valuesGiven } from '../../../../shared/rule.ts';
import type { StepKey } from '../../../../shared/workflow.ts';
import { FIRST_STEP } from '../../../../shared/workflow.ts';

/** The values of a thread, by the key of their attribute, as it keeps them. */
export type Values = Record<string, ValueOfEmail>;

/** The values of a thread as a line reads them: by attribute, whoever gave them. */
export const plainValues = (values: Values): Record<string, string> => Object.fromEntries(Object.entries(values).flatMap(([key, { value }]) => (value === undefined ? [] : [[key, value]])));

/** What a thread holds that a rule may give: where it stands, which rule put it there (none: a member did, or nobody), its values. */
export interface Held {
  status: StepKey;
  statusRule: RuleKind | null;
  values: Values;
}

/** What a thread holds when it starts: it is to sort, and has no value. */
export const STARTING: Held = { status: FIRST_STEP, statusRule: null, values: {} };

/** Whether a rule may give a value where the thread holds this one: none, or one a rule gave. */
const mayTake = (had: ValueOfEmail | undefined): boolean => had === undefined || had.rule !== undefined;

const sameValue = (a: ValueOfEmail | undefined, b: ValueOfEmail | undefined): boolean => a?.value === b?.value && a?.rule === b?.rule;

/** Whether two holdings say the same. */
export const sameHeld = (a: Held, b: Held): boolean =>
  a.status === b.status && a.statusRule === b.statusRule && [...new Set([...Object.keys(a.values), ...Object.keys(b.values)])].every((key) => sameValue(a.values[key], b.values[key]));

/** Which line gave a thread what it holds: by the key of an attribute, the step among them (decision 0156). */
export type LinesByKey = Record<string, number>;

/** What a line changed of a thread, each said to be its own: the step it moved it to, and the values it gave. Nothing, of a rule that keeps no line. */
export function givenByLine(was: Held, next: Held, line: number | undefined): LinesByKey {
  if (line === undefined) return {};
  const keys = Object.keys(next.values).filter((key) => !sameValue(was.values[key], next.values[key]));
  return Object.fromEntries([...(next.status === was.status ? [] : [STATUS]), ...keys].map((key) => [key, line]));
}

/** What a thread holds once a rule gave it what it gives: its step, and each value it may take. Nothing, when it changes nothing. */
export function heldOnceGiven(held: Held, gives: Gives, rule: RuleKind): Held | undefined {
  const moves = gives.status !== undefined && gives.status !== held.status;
  const values = { ...held.values };
  for (const [key, value] of valuesGiven(gives)) if (mayTake(values[key])) values[key] = { value, rule };
  const next: Held = moves ? { status: gives.status!, statusRule: rule, values } : { status: held.status, statusRule: held.statusRule, values };
  return sameHeld(next, held) ? undefined : next;
}

/**
 * What a thread holds once what a rule gave it is taken back, where it still holds it: to sort again, when it stands where the rule
 * put it; and each value it gave back to what the line gave before (`was`), or none. Nothing, when nothing of it is left to take back.
 */
export function heldOnceTakenBack(held: Held, gives: Gives, was: Gives | null, rule: RuleKind): Held | undefined {
  const back = gives.status !== undefined && held.status === gives.status && held.statusRule === rule;
  const values = { ...held.values };
  for (const [key, value] of valuesGiven(gives)) {
    if (!sameValue(values[key], { value, rule })) continue;
    const before = was?.[key];
    if (before === undefined) delete values[key];
    else values[key] = { value: before, rule };
  }
  const next: Held = back ? { status: FIRST_STEP, statusRule: null, values } : { status: held.status, statusRule: held.statusRule, values };
  return sameHeld(next, held) ? undefined : next;
}
