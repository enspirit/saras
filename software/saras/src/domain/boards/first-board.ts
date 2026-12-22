// The board an organisation may be furnished with (shared/furnishing.ts, decision 0137): shared, every conversation on it, split
// into a sub-board per value of one of its attributes, each a kanban. It is named after the attribute, in the language of who asks.
import type { Attribute } from '../../../shared/attribute.ts';
import type { BoardGiven } from '../../../shared/board.ts';

/** How the board is named, by language: `{name}` is the name of the attribute. */
const NAMED: Record<string, string> = { en: 'By {name}', fr: 'Par {name}' };

/** The board that splits by an attribute, in this language; in English when we do not have it. */
export const firstBoard = (attribute: Pick<Attribute, 'key' | 'name'>, language: string): BoardGiven => ({
  name: (NAMED[language] ?? NAMED[language.split('-')[0] ?? ''] ?? NAMED.en!).replace('{name}', attribute.name.toLowerCase()),
  shared: true,
  mode: 'kanban',
  filter: {},
  split: { attribute: attribute.key, mode: 'kanban' },
});
