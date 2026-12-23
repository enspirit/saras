// Pure: attributes of emails — what an attribute given is reduced to, and how one is told.
import { ATTRIBUTE_KINDS, STATUS, VALUE_COLORS } from '../../../../shared/attribute.ts';
import type { Attribute, AttributeGiven, AttributeKind, AttributeValue, ValueGiven } from '../../../../shared/attribute.ts';
import { STEPS } from '../../../../shared/workflow.ts';
import { accept, refuse } from '../../refusal.ts';
import type { Verdict } from '../../refusal.ts';
import { clipped } from '../../given.ts';

const oneOf = <T extends string>(known: readonly T[], value: unknown, otherwise: T): T => known.find((item) => item === value) ?? otherwise;

/** One value as it is given: its label alone, or its label and its colour, and the key of the value it is when it says one. */
const valueGiven = (given: unknown): ValueGiven => {
  const { key, label, color } = given && typeof given === 'object' ? (given as { key?: unknown; label?: unknown; color?: unknown }) : { key: undefined, label: given, color: undefined };
  const named = clipped(typeof key === 'number' ? String(key) : key, 60);
  return { ...(named ? { key: named } : {}), label: clipped(label, 60), color: oneOf(VALUE_COLORS, color, 'grey') };
};

/** The values of a choice, each once, in the order given. */
export function valuesGiven(value: unknown): ValueGiven[] {
  const seen = new Set<string>();
  const values = (Array.isArray(value) ? value : []).map(valueGiven).filter(({ label }) => label && !seen.has(label) && seen.add(label));
  return values.slice(0, 30);
}

/** ReqPre of CreateAttribute and EditAttribute: a name; for a choice, at least two values. */
export function attributeGiven(given: Record<string, unknown>): Verdict<AttributeGiven> {
  const name = clipped(given.name, 60);
  const kind: AttributeKind = oneOf(ATTRIBUTE_KINDS, given.kind, 'choice');
  const values = kind === 'choice' ? valuesGiven(given.values) : [];
  if (!name) return refuse('invalid', 'attributes.nameRequired');
  if (kind === 'choice' && values.length < 2) return refuse('invalid', 'attributes.valuesRequired');
  return accept({ name, kind, values });
}

/** A value as an attribute keeps it: one removed is kept as gone, so that its key is never given to another (decision 0152). */
export interface ValueKept extends AttributeValue {
  gone?: true;
}

const highest = (values: { key: string }[]): number => Math.max(0, ...values.map(({ key }) => Number(key)).filter(Number.isInteger));

/**
 * The values given, each with its key, and those no longer given, as gone. A value keeps the key it names, or that of the value of
 * its label; one that names no key takes that of the value at its place, which it renames, unless another took it; any other takes
 * a number never given. A key is never given to another value: the threads, boards and rules that hold it keep what it meant.
 */
export function valuesKeyed(kept: ValueKept[], given: ValueGiven[]): ValueKept[] {
  const live = kept.filter((value) => !value.gone);
  const taken = new Set<string>();
  const take = (key: string | undefined): string | undefined => (key === undefined || taken.has(key) ? undefined : (taken.add(key), key));
  const named = given.map((value) => take((kept.find((one) => one.key === value.key) ?? kept.find((one) => one.label === value.label))?.key));
  const placed = named.map((key, place) => key ?? (given[place]!.key === undefined ? take(live[place]?.key) : undefined));
  let last = highest(kept);
  const values = given.map(({ label, color }, place) => ({ key: placed[place] ?? String(++last), label, color }));
  return [...values, ...kept.filter(({ key }) => !taken.has(key)).map((value) => ({ ...value, gone: true as const }))];
}

/** The values of the pre-configured attribute: fixed, because the application relies on them. Their colours are what they start with. */
export const STATUS_VALUES: AttributeValue[] = STEPS.map(({ key, label, color }) => ({ key, label, color }));

export const isSystem = (key: string): boolean => key === STATUS;

/**
 * The values of the pre-configured attribute in the colours given for them. Each value keeps its
 * place, so the colour given at its place is its own; where none we know is given, it keeps the one it has.
 */
export const recolored = (values: AttributeValue[], given: unknown): AttributeValue[] =>
  values.map((value, place) => ({ ...value, color: oneOf(VALUE_COLORS, (Array.isArray(given) ? given[place] : undefined)?.color, value.color ?? 'grey') }));

/** The same from how the colours are kept: by the key of each value. */
export function inColorsKept(values: AttributeValue[], valuesJson: string | undefined): AttributeValue[] {
  const kept = JSON.parse(valuesJson || '[]') as { key?: string; color?: string }[];
  return recolored(values, values.map(({ key }) => kept.find((one) => one.key === key)));
}

/** An attribute as it is told, from how it is kept. */
export interface AttributeKept {
  key: string;
  name: string;
  kind: AttributeKind;
  values_json: string;
}
export const attributeTold = (kept: AttributeKept): Attribute => ({
  key: kept.key,
  name: kept.name,
  kind: kept.kind,
  values: (JSON.parse(kept.values_json) as ValueKept[]).filter((value) => !value.gone),
  system: isSystem(kept.key),
});

/** The key of an attribute as a filter or a prompt may name it: where an email stands, or the number of one of the organisation's own. */
export const isAttributeKey = (key: string): boolean => key === STATUS || /^[0-9]+$/.test(key);

/** Values by attribute, as they are kept: only attributes we know how to name, only those with a value. */
export function attributeValuesGiven(named: Record<string, unknown>): Record<string, string[]> {
  const texts = (value: unknown): string[] => (Array.isArray(value) ? [...new Set(value.map((v) => clipped(v, 60)).filter(Boolean))] : []);
  const kept = Object.entries(named).filter(([key, values]) => isAttributeKey(key) && texts(values).length);
  return Object.fromEntries(kept.map(([key, values]) => [key, texts(values)]));
}
