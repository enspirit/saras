// Pure: what merging conversations into one card decides (decision 0157): the values the card has, of its own and of those it took;
// and, once they are separated, the values it is left with.
import type { ValueOfEmail } from '../../../../shared/attribute.ts';

type Values = Record<string, ValueOfEmail>;

/** A conversation another takes: its thread, and its values. */
export interface Taken {
  thread: number;
  values: Values;
}

/** The values of a card, and the attributes each conversation it took gave it a value for. */
export interface Together {
  values: Values;
  gave: Map<number, string[]>;
}

/** The card keeps its values. Where it has none for an attribute, the first conversation it takes that has one gives it. */
export function valuesTogether(own: Values, taken: Taken[]): Together {
  const values = { ...own };
  const gave = new Map<number, string[]>();
  for (const { thread, values: theirs } of taken) {
    const given = Object.keys(theirs).filter((key) => !(key in values));
    for (const key of given) values[key] = theirs[key]!;
    gave.set(thread, given);
  }
  return { values, gave };
}

/**
 * Which sorting line gave each value of a card (decision 0156), once others gave it some of theirs: the line that gave a conversation the value
 * it gives, and none where none did.
 */
export function linesTogether(own: Record<string, number>, taken: { thread: number; lines: Record<string, number> }[], gave: Together['gave']): Record<string, number> {
  const given = taken.flatMap(({ thread, lines }) => (gave.get(thread) ?? []).map((key): [string, number | undefined] => [key, lines[key]]));
  const lines: Record<string, number | undefined> = { ...own, ...Object.fromEntries(given) };
  return Object.fromEntries(Object.entries(lines).filter((entry): entry is [string, number] => entry[1] !== undefined));
}

/** The values a card is left with once the conversations it took leave: what each gave goes with it, unless a member changed it since. */
export function valuesApart(card: Values, leaving: (Taken & { gave: string[] })[]): Values {
  const goes = (key: string): boolean => leaving.some(({ values, gave }) => gave.includes(key) && values[key]?.value === card[key]?.value);
  return Object.fromEntries(Object.entries(card).filter(([key]) => !goes(key)));
}

/** The emails that name the conversations to merge: whole numbers, each once, two hundred at most; none for what is no list of them. */
export const MERGED_MAX = 200;
export function namedToMerge(id: unknown, ids: unknown): number[] {
  const named = Array.isArray(ids) ? [...new Set([id, ...ids].map(Number))] : [];
  return named.length <= MERGED_MAX && named.every((n) => Number.isInteger(n) && n > 0) ? named : [];
}
