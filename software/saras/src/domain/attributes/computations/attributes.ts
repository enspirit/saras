// Pure: attributes of emails — what an attribute given is reduced to, and how one is told.
import { ATTRIBUTE_KINDS, STATUS, VALUE_COLORS } from '../../../../shared/attribute.ts';
import type { Attribute, AttributeGiven, AttributeKind, AttributeValue, ValueGiven } from '../../../../shared/attribute.ts';
import { STEPS } from '../../../../shared/workflow.ts';
import { accept, refuse } from '../../refusal.ts';
import type { Verdict } from '../../refusal.ts';
import { clipped } from '../../given.ts';

const oneOf = <T extends string>(known: readonly T[], value: unknown, otherwise: T): T => known.find((item) => item === value) ?? otherwise;

/** One value as it is given: its label alone, or its label and its colour. */
const valueGiven = (given: unknown): ValueGiven => {
  const { label, color } = given && typeof given === 'object' ? (given as { label?: unknown; color?: unknown }) : { label: given, color: undefined };
  return { label: clipped(label, 60), color: oneOf(VALUE_COLORS, color, 'grey') };
};

/** The values of a choice, each once: each keeps its place as its key. */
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
  values: JSON.parse(kept.values_json),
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
