// The boards an organisation may be furnished with (shared/furnishing.ts, decisions 0137 and 0144), each shared and named in the
// language of who asks. With the type of an email, two: the work, what a person wrote, split into a kanban per value of the
// attribute asked when one is; and what is set aside, the rest, split into a list per value of the type. Without the type, one,
// every conversation on it, split by the attribute asked and named after it; none when none is asked.
import type { Attribute } from '../../../shared/attribute.ts';
import type { BoardGiven } from '../../../shared/board.ts';

/** How the boards are named, by language: `{name}` is the name of the attribute a board splits by. */
const NAMED: Record<string, { by: string; work: string; aside: string }> = {
  en: { by: 'By {name}', work: 'Work', aside: 'Set aside' },
  fr: { by: 'Par {name}', work: 'À traiter', aside: 'Mis de côté' },
};
const namesIn = (language: string) => NAMED[language] ?? NAMED[language.split('-')[0] ?? ''] ?? NAMED.en!;

type Named = Pick<Attribute, 'key' | 'name'>;
/** The type of an email, by its key and the keys of its values: the first says a person wrote it. */
type Typed = { key: string; values: { key: string }[] };

/** The board that splits by an attribute, every conversation on it, in this language; in English when we do not have it. */
export const firstBoard = (attribute: Named, language: string): BoardGiven =>
  ({ name: namesIn(language).by.replace('{name}', attribute.name.toLowerCase()), shared: true, mode: 'kanban', filter: {}, split: { attribute: attribute.key, mode: 'kanban' } });

/** The work and what is set aside, of an organisation whose emails have a type: what a person wrote, and everything else. */
function byType(type: Typed, split: Named | undefined, language: string): BoardGiven[] {
  const [person, ...rest] = type.values.map(({ key }) => key);
  if (!person || !rest.length) return [];
  const names = namesIn(language);
  return [
    { name: names.work, shared: true, mode: 'kanban', filter: { attributes: { [type.key]: [person] } }, ...(split ? { split: { attribute: split.key, mode: 'kanban' as const } } : {}) },
    { name: names.aside, shared: true, mode: 'list', filter: { attributes: { [type.key]: [rest[0]!, ...rest.slice(1)] } }, split: { attribute: type.key, mode: 'list' } },
  ];
}

/** The boards of a furnishing: two with the type, one without it when an attribute to split by is asked, none otherwise. */
export const firstBoards = (type: Typed | undefined, split: Named | undefined, language: string): BoardGiven[] =>
  type ? byType(type, split, language) : split ? [firstBoard(split, language)] : [];
