// The filters of the process, beside its title: those that are set, each with the cross that takes it away, and on a large
// screen who wrote last, as a switch, then the first ones it can be filtered on, so that three at least are offered; then a menu of the others. It is filtered
// on where a thread stands, the mailboxes, the values of each attribute of the organisation, who wrote last. Several values
// of one of them may be chosen, any of which will do. Each choice is kept in the address, and the kanban is
// read again as filtered. What is filtered is a click from a board.

import type { Attribute, AttributeValue } from '../../shared/attribute.ts';
import { LAST_WORDS } from '../../shared/board.ts';
import type { BoardFilter, LastWord } from '../../shared/board.ts';
import type { Mailbox } from '../../shared/mailbox.ts';
import { t } from '../i18n.ts';
import { goTo } from '../navigation.ts';
import { session } from '../session.ts';
import { attributeName, valueLabel } from './attribute-names.ts';
import { chipOf } from './attribute-values.ts';
import { boardHref } from './board-addresses.ts';
import type { BoardOnScreen } from './boards-on-screen.ts';
import { filterQuery, isFiltered } from './process-filter.ts';
import { Button } from '../ui/atoms/button.ts';
import { ValueChip } from '../ui/atoms/value-chip.ts';
import type { Tone } from '../ui/atoms/value-chip.ts';
import type { Child } from '../ui/dom.ts';
import { ValueList } from '../ui/molecules/attribute-bar.ts';
import { FilterBar } from '../ui/molecules/filter-bar.ts';
import type { FilterEntry } from '../ui/molecules/filter-bar.ts';
import { Segmented } from '../ui/molecules/segmented.ts';
import { GroupedMenu } from '../ui/molecules/selection-bar.ts';
import type { MenuChoice } from '../ui/molecules/selection-bar.ts';

/** A change of the filter: what it becomes. */
type Change = (to: (filter: BoardFilter) => BoardFilter) => void;

/** The filter without what says nothing: an attribute or the mailboxes left with no value. */
function tidied({ attributes = {}, mailbox, ...others }: BoardFilter): BoardFilter {
  const named = Object.entries(attributes).filter(([, values]) => values.length);
  return { ...others, ...(mailbox?.length ? { mailbox } : {}), ...(named.length ? { attributes: Object.fromEntries(named) } : {}) };
}

/** A list with one more, or without it when it was there. */
const toggled = <T>(list: readonly T[] = [], one: T): T[] => (list.includes(one) ? list.filter((other) => other !== one) : [...list, one]);

const removing = (label: string): string => t('boards.removeValue', { label });

/** One thing the process is filtered on: what it is named, the values it can take and those chosen, and how a filter is changed by one of them, or left without it. */
interface Filtered<V> {
  name: string;
  values: V[];
  chosen: V[];
  label: (value: V) => string;
  chip: (value: V, small: boolean) => Child;
  tone?: (value: V) => Tone | undefined;
  toggle: (value: V) => (filter: BoardFilter) => BoardFilter;
  clear: (filter: BoardFilter) => BoardFilter;
}

const mailboxes = (all: Mailbox[], filter: BoardFilter): Filtered<Mailbox> => ({
  name: t('boards.mailbox'), values: all, chosen: all.filter((m) => filter.mailbox?.includes(m.id)),
  label: (m) => m.email,
  chip: (m, small) => (small ? ValueChip(m.email.split('@')[0] ?? m.email, { small, plain: true, title: m.email }) : m.email),
  toggle: (m) => (f) => ({ ...f, mailbox: toggled<number>(f.mailbox, m.id) as BoardFilter['mailbox'] }),
  clear: ({ mailbox: _, ...others }) => others,
});

const valuesOf = (attribute: Attribute, filter: BoardFilter): Filtered<AttributeValue> => ({
  name: attributeName(attribute), values: attribute.values, chosen: attribute.values.filter((v) => (filter.attributes?.[attribute.key] as string[] | undefined)?.includes(v.key)),
  label: (v) => valueLabel(attribute, v),
  chip: (v, small) => chipOf(attribute, v, small),
  tone: (v) => v.color,
  toggle: (v) => (f) => ({ ...f, attributes: { ...f.attributes, [attribute.key]: toggled<string>(f.attributes?.[attribute.key], v.key) } as BoardFilter['attributes'] }),
  clear: (f) => ({ ...f, attributes: { ...f.attributes, [attribute.key]: [] } as unknown as BoardFilter['attributes'] }),
});

/** Who wrote last, said with the words a card says it with: them or us, one at a time. */
const lastWords = (filter: BoardFilter): Filtered<LastWord> => ({
  name: t('boards.lastWord'), values: [...LAST_WORDS], chosen: filter.lastWord ? [filter.lastWord] : [],
  label: (word) => t(`mailbox.thread.${word}`),
  chip: (word, small) => (small ? ValueChip(t(`mailbox.thread.${word}`), { small, plain: true }) : t(`mailbox.thread.${word}`)),
  toggle: (word) => ({ lastWord, ...others }) => (lastWord === word ? others : { ...others, lastWord: word }),
  clear: ({ lastWord: _, ...others }) => others,
});

/** A filter on the line: its values and its cross when it is set, and its menu to choose others. */
const entryOf = <V>(one: Filtered<V>, change: Change): FilterEntry => ({
  name: one.name,
  value: one.chosen.length ? ValueList(one.chosen.map((value) => one.chip(value, true))) : undefined,
  choices: one.values.map((value) => ({ label: one.chip(value, false), chosen: one.chosen.includes(value), tone: one.tone?.(value), removeLabel: removing(one.label(value)), onToggle: () => change(one.toggle(value)) })),
  clearLabel: t('boards.filterRemove', { name: one.name }), onClear: one.chosen.length ? () => change(one.clear) : undefined,
});

/** What can still be filtered on, under the name of each thing: the values it does not have yet. */
const groupOf = <V>(one: Filtered<V>, change: Change): { title: string; choices: MenuChoice[] } =>
  ({ title: one.name, choices: one.values.filter((value) => !one.chosen.includes(value)).map((value) => ({ label: one.chip(value, false), onPick: () => change(one.toggle(value)) })) });

/** Once something is filtered: the way back to everything, when several things are; and the way to keep it as a board, which then asks for its name. */
const kept = (filter: BoardFilter, set: number, show: (filter: BoardFilter) => void): Child => isFiltered(filter) && [
  set > 1 && Button(t('boards.filterClearAll'), { variant: 'ghost', size: 'small', onClick: () => show({}) }),
  Button(t('boards.keep'), { size: 'small', title: t('boards.keepHint'), onClick: () => goTo(`#/boards/new?${new URLSearchParams(filterQuery(filter))}`) }),
];

/** One thing the process can be filtered on, ready for the line: whether it is set, its entry when it is, and what it still offers. */
interface Thing {
  set: boolean;
  /** Whether it is put on the line before it is set, where there is room. */
  offered: boolean;
  entry: FilterEntry;
  group: { title: string; choices: MenuChoice[] };
}

const thing = <V>(one: Filtered<V>, change: Change, offered = true): Thing => ({ set: one.chosen.length > 0, offered, entry: entryOf(one, change), group: groupOf(one, change) });

const attributes = (system: boolean, filter: BoardFilter, change: Change): Thing[] =>
  session.attributes.filter((a) => a.system === system && a.values.length).map((a) => thing(valuesOf(a, filter), change, !system));

/** Everything the process can be filtered on: where a thread stands, the mailboxes when there are several, the attributes of the organisation that have values, who wrote last. */
const everything = (all: Mailbox[], filter: BoardFilter, change: Change): Thing[] => [
  ...attributes(true, filter, change),
  ...(all.length > 1 ? [thing(mailboxes(all, filter), change)] : []),
  ...attributes(false, filter, change),
];

/** Who wrote last as a switch, where there is room for it: everyone, them, us. It is the first of the filters, and always there. */
const lastWordSwitch = (filter: BoardFilter, change: Change): HTMLElement =>
  Segmented([{ value: '', label: t('boards.filterEitherWord') }, ...LAST_WORDS.map((word) => ({ value: word, label: t(`mailbox.thread.${word}`) }))], {
    current: filter.lastWord ?? '', label: t('boards.lastWord'),
    onChoose: (word) => change(({ lastWord: _, ...others }) => (word ? { ...others, lastWord: word as LastWord } : others)),
  });

/** How many filters a large screen always has on the line, set or not. */
const OFFERED = 3;

/** The filters on the line: those that are set and, where there is room for `least`, the first of the others. Where a thread stands is what the columns say: it is not offered there, and waits among the others. */
function onTheLine(things: Thing[], least: number): Thing[] {
  let room = least - things.filter((one) => one.set).length;
  return things.filter((one) => one.set || (one.offered && room-- > 0));
}

/** The filters of the process, beside its title: those on the line, then the menu of the others. However many attributes there are, the line holds what is filtered and little more. */
export function processFilters({ definition: { origin, filter } }: BoardOnScreen, all: Mailbox[]): HTMLElement {
  // The address alone is changed: the page of the new one is then shown once, and the menu a value was chosen in is closed: one value is what is wanted most often, and another is a press away.
  const show = (next: BoardFilter): void => void (location.hash = boardHref(origin, '', undefined, null, filterQuery(tidied(next))));
  const change: Change = (to) => show(to(filter));
  const wide = matchMedia('(min-width: 1100px)').matches;
  const things = [...everything(all, filter, change), ...(wide ? [] : [thing(lastWords(filter), change)])];
  const shown = onTheLine(things, wide ? OFFERED - 1 : 0);
  const set = things.filter((one) => one.set).length + (wide && filter.lastWord ? 1 : 0);
  const others = things.filter((one) => !shown.includes(one)).map((one) => one.group);
  const add = others.length > 0 && GroupedMenu(t(wide ? 'boards.filterMore' : 'boards.filter'), others, { variant: 'ghost' });
  return FilterBar({ label: t('boards.filters'), first: wide && lastWordSwitch(filter, change), entries: shown.map((one) => one.entry), add, actions: kept(filter, set, show) });
}
