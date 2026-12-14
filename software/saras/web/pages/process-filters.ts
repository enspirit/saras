// The filters of the process, beside its title: on a large screen who wrote last, as a switch; since when; then one button
// that says how many things are filtered on and opens them all. It is filtered on where a thread stands, the mailboxes,
// the values of each attribute of the organisation, who wrote last. Several values of one of them may be chosen, any of
// which will do. Each choice is kept in the address, and the kanban is read again as filtered. What is filtered is a
// click from a board.

import type { Attribute, AttributeValue } from '../../shared/attribute.ts';
import type { BoardFilter } from '../../shared/board.ts';
import type { Mailbox } from '../../shared/mailbox.ts';
import { t } from '../i18n.ts';
import { goTo } from '../navigation.ts';
import { session } from '../session.ts';
import { attributeName, valueLabel } from './attribute-names.ts';
import { chipOf } from './attribute-values.ts';
import { boardHref } from './board-addresses.ts';
import type { BoardOnScreen } from './boards-on-screen.ts';
import { filterQuery, isFiltered, turnOf, turnSaid, withTurn } from './process-filter.ts';
import type { Turn } from './process-filter.ts';
import { TURNS } from './list-last-word.ts';
import { sinceControl } from './since.ts';
import { Button } from '../ui/atoms/button.ts';
import { ValueChip } from '../ui/atoms/value-chip.ts';
import type { Tone } from '../ui/atoms/value-chip.ts';
import type { Child } from '../ui/dom.ts';
import { FilterBar, FilterButton } from '../ui/molecules/filter-bar.ts';
import type { FilterKept, FilterSection } from '../ui/molecules/filter-bar.ts';
import { Segmented } from '../ui/molecules/segmented.ts';

/** A change of the filter: what it becomes. */
type Change = (to: (filter: BoardFilter) => BoardFilter) => void;

/** The filter without what says nothing: an attribute or the mailboxes left with no value. */
function tidied({ attributes = {}, mailbox, ...others }: BoardFilter): BoardFilter {
  const named = Object.entries(attributes).filter(([, values]) => values.length);
  return { ...others, ...(mailbox?.length ? { mailbox } : {}), ...(named.length ? { attributes: Object.fromEntries(named) } : {}) };
}

/** A list with one more, or without it when it was there. */
const toggled = <T>(list: readonly T[] = [], one: T): T[] => (list.includes(one) ? list.filter((other) => other !== one) : [...list, one]);

/** One thing the process is filtered on: what it is named, the values it can take and those chosen, and how a filter is changed by one of them, or left without it. */
interface Filtered<V> {
  name: string;
  values: V[];
  chosen: V[];
  label: (value: V) => string;
  chip: (value: V, small: boolean) => Child;
  tone?: (value: V) => Tone | undefined;
  toggle: (value: V) => (filter: BoardFilter) => BoardFilter;
}

const mailboxes = (all: Mailbox[], filter: BoardFilter): Filtered<Mailbox> => ({
  name: t('boards.mailbox'), values: all, chosen: all.filter((m) => filter.mailbox?.includes(m.id)),
  label: (m) => m.email,
  chip: (m, small) => (small ? ValueChip(m.email.split('@')[0] ?? m.email, { small, plain: true, title: m.email }) : m.email),
  toggle: (m) => (f) => ({ ...f, mailbox: toggled<number>(f.mailbox, m.id) as BoardFilter['mailbox'] }),
});

const valuesOf = (attribute: Attribute, filter: BoardFilter): Filtered<AttributeValue> => ({
  name: attributeName(attribute), values: attribute.values, chosen: attribute.values.filter((v) => (filter.attributes?.[attribute.key] as string[] | undefined)?.includes(v.key)),
  label: (v) => valueLabel(attribute, v),
  chip: (v, small) => chipOf(attribute, v, small),
  tone: (v) => v.color,
  toggle: (v) => (f) => ({ ...f, attributes: { ...f.attributes, [attribute.key]: toggled<string>(f.attributes?.[attribute.key], v.key) } as BoardFilter['attributes'] }),
});

/** Whose turn it is, said with the words a card says it with: them, us, or a reply being written, one at a time. */
const lastWords = (filter: BoardFilter): Filtered<Turn> => ({
  name: t('boards.lastWord'), values: TURNS.filter(Boolean), chosen: turnSaid(filter) ? [turnSaid(filter)] : [],
  label: (turn) => t(`mailbox.thread.${turn}`),
  chip: (turn, small) => (small ? ValueChip(t(`mailbox.thread.${turn}`), { small, plain: true }) : t(`mailbox.thread.${turn}`)),
  toggle: (turn) => (f) => withTurn(f, turnSaid(f) === turn ? '' : turn),
});

/** One thing filtered on as a section of the menu: its values, those chosen ticked, each changing the filter when it is pressed. */
const sectionOf = <V>(one: Filtered<V>, change: Change): FilterSection => ({
  key: one.name, name: one.name,
  choices: one.values.map((value) => ({ label: one.chip(value, false), words: one.label(value), chosen: one.chosen.includes(value), onToggle: () => change(one.toggle(value)) })),
});

/** Once something is filtered, the way to keep it as a board, which then asks for its name. */
const keeping = (filter: BoardFilter): Child => isFiltered(filter) &&
  Button(t('boards.keep'), { size: 'small', title: t('boards.keepHint'), onClick: () => goTo(`#/boards/new?${new URLSearchParams(filterQuery(filter))}`) });

/** One thing the process can be filtered on: whether it is set, and its section. */
interface Thing {
  set: boolean;
  section: FilterSection;
}

const thing = <V>(one: Filtered<V>, change: Change): Thing => ({ set: one.chosen.length > 0, section: sectionOf(one, change) });

const attributes = (system: boolean, filter: BoardFilter, change: Change): Thing[] =>
  session.attributes.filter((a) => a.system === system && a.values.length).map((a) => thing(valuesOf(a, filter), change));

/** Everything the process can be filtered on: where a thread stands, the mailboxes when there are several, the attributes of the organisation that have values, who wrote last. */
const everything = (all: Mailbox[], filter: BoardFilter, change: Change): Thing[] => [
  ...attributes(true, filter, change),
  ...(all.length > 1 ? [thing(mailboxes(all, filter), change)] : []),
  ...attributes(false, filter, change),
];

/** The words of the switch: shorter than those of a card, which stand alone; these stand side by side under the name of what they filter. */
const SWITCH: Record<Turn, string> = { '': 'boards.filterEitherWord', theirs: 'boards.filterTheirs', ours: 'boards.filterOurs', drafting: 'boards.filterDrafting' };

/** Whose turn it is as a switch, where there is room for it: everyone, them, us, and a reply being written. */
const lastWordSwitch = (filter: BoardFilter, change: Change): HTMLElement =>
  Segmented(TURNS.map((turn) => ({ value: turn, label: t(SWITCH[turn]) })), {
    current: turnSaid(filter), label: t('boards.lastWord'),
    onChoose: (turn) => change((f) => withTurn(f, turn as Turn)),
  });

/** What the menu of the filters keeps while the page is drawn again: whether it is open, the sections unfolded, what is searched. */
const kept: FilterKept = { open: false, unfolded: new Set(), search: '' };

/** The filters of the process, beside its title: whose turn it is as a switch where there is room, since when, then the button of the filters, which says how many things are filtered on. */
export function processFilters({ definition: { origin, filter } }: BoardOnScreen, all: Mailbox[]): HTMLElement {
  // The address alone is changed: the page of the new one is then shown, and the menu opens again as it was left.
  const show = (next: BoardFilter): void => void (location.hash = boardHref(origin, '', undefined, null, filterQuery(tidied(next))));
  const change: Change = (to) => show(to(filter));
  const wide = matchMedia('(min-width: 1100px)').matches;
  const things = [...everything(all, filter, change), ...(wide ? [] : [thing(lastWords(filter), change)])];
  const filters = FilterButton({
    label: t('boards.filter'), count: things.filter((one) => one.set).length, clearLabel: t('boards.filterClearAll'), onClear: () => show(wide ? turnOf(filter) : {}),
    searchLabel: t('boards.filterSearch'), sections: things.map((one) => one.section), kept, foot: keeping(filter),
  });
  return FilterBar({ label: t('boards.filters'), first: [wide && lastWordSwitch(filter, change), sinceControl()], filters });
}
