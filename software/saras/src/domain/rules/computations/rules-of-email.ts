// Pure: which sorting lines gave a thread what it holds (decision 0156). What it holds that a rule gave says so; which line that was
// is kept beside it since migration 0057, by the key of the attribute. None is guessed for what was given before, nor in the place of a
// line taken away: that one cannot be named is said.
import { STATUS } from '../../../../shared/attribute.ts';
import type { KnownAs } from '../../../../shared/rules-of-email.ts';
import type { Held, LinesByKey } from './given.ts';
import { SORTING } from './rules.ts';
import type { Line } from './sorting-lines.ts';

/** A thread a rule may have sorted: what it holds, and which lines gave it that, where it is kept. */
export interface Sorted extends Held {
  lines: LinesByKey;
}

/** What the lines gave a thread that it still holds: the value, by the key of the attribute, the step among them. */
export const givenByLines = ({ status, statusRule, values }: Held): [string, string][] => [
  ...(statusRule === SORTING.kind ? [[STATUS, status] as [string, string]] : []),
  ...Object.entries(values).flatMap(([key, { value, rule }]): [string, string][] => (rule === SORTING.kind ? [[key, value]] : [])),
];

/** The line that gave a thread a value, and how it is known; nothing, when none can be named. */
function ruleOf(lines: Line[], thread: Sorted, [key, value]: [string, string]): { id: number; known: KnownAs } | undefined {
  const line = lines.find(({ id }) => id === thread.lines[key]);
  return line && { id: line.id, known: line.gives[key] === value ? 'kept' : 'changed' };
}

/** The lines that gave a thread what it holds, each once, in the order of what it holds, its step first; and whether one of them cannot be named. */
export function rulesOf<L extends Line>(lines: L[], thread: Sorted): { rules: { line: L; known: KnownAs }[]; unknown: boolean } {
  const found = givenByLines(thread).map((given) => ruleOf(lines, thread, given));
  const named = new Map<number, KnownAs>();
  for (const rule of found) if (rule && !named.has(rule.id)) named.set(rule.id, rule.known);
  return { rules: [...named].map(([id, known]) => ({ line: lines.find((line) => line.id === id)!, known })), unknown: found.includes(undefined) };
}
