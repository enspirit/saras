// Which rules sorted the conversation of an email, and what they read of it: what "By a rule" opens (decision 0156).
import type { SortingLine } from './rule.ts';

/**
 * Whether a line that gave the conversation what it holds, as was kept when it did, still gives that (`kept`), or gives something
 * else since (`changed`).
 */
export type KnownAs = 'kept' | 'changed';

/** A line that sorted a conversation. */
export interface RuleOfEmail {
  line: SortingLine;
  known: KnownAs;
}

/** A header of an email, by its name; no value, of one saras only kept that it was there. */
export interface HeaderKept {
  name: string;
  value: string | null;
}

/** The rules that gave a conversation what it holds, and the headers of the email that started it, those saras keeps. */
export interface RulesOfEmail {
  rules: RuleOfEmail[];
  /** Whether something of it was given by a rule nobody can name any more: taken away or replaced since, or never kept. */
  unknown: boolean;
  headers: HeaderKept[];
}
