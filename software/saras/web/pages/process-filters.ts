// The filters of the process, beside its title: those that are set, each with the cross that takes it away, and on a large
// screen who wrote last before them, as a switch; then a menu of everything else. It is filtered
// on where a thread stands, the mailboxes, the values of each attribute of the organisation, who wrote last. Several values
// of one of them may be chosen, any of which will do. Each choice is kept in the address, and the kanban is
// read again as filtered. What is filtered is a click from a board.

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
import { filterQuery, isFiltered, turnSaid, withTurn } from './process-filter.ts';
import type { Turn } from './process-filter.ts';
import { turnsOffered } from './list-last-word.ts';
import type { ThreadSummary } from '../../shared/email.ts';
import { Button } from '../ui/atoms/button.ts';
import { ValueChip } from '../ui/atoms/value-chip.ts';
import type { Tone } from '../ui/atoms/value-chip.ts';
import type { Child } from '../ui/dom.ts';
import { ValueList } from '../ui/molecules/attribute-bar.ts';
import { FilterBar } from '../ui/molecules/filter-bar.ts';
import type { FilterEntry } from '../ui/molecules/filter-bar.ts';
import { Segmented } from '../ui/molecules/segmented.ts';
import { GroupedMenu } from '../ui/molecules/menu.ts';
import type { MenuChoice } from '../ui/molecules/menu.ts';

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

/** Whose turn it is, said with the words a card says it with: them, us, or a reply being written where one is, one at a time. */
const lastWords = (filter: BoardFilter, threads: ThreadSummary[]): Filtered<Turn> => ({
  name: t('boards.lastWord'), values: turnsOffered(turnSaid(filter), threads).filter(Boolean), chosen: turnSaid(filter) ? [turnSaid(filter)] : [],
  label: (turn) => t(`mailbox.thread.${turn}`),
  chip: (turn, small) => (small ? ValueChip(t(`mailbox.thread.${turn}`), { small, plain: true }) : t(`mailbox.thread.${turn}`)),
  toggle: (turn) => (f) => withTurn(f, turnSaid(f) === turn ? '' : turn),
  clear: (f) => withTurn(f, ''),
});

/** A filter on the line: its values and its cross when it is set, and its menu to choose others. */
const entryOf = <V>(one: Filtered<V>, change: Change): FilterEntry => ({
  name: one.name,
  value: ValueList(one.chosen.map((value) => one.chip(value, true))),
  choices: one.values.map((value) => ({ label: one.chip(value, false), chosen: one.chosen.includes(value), tone: one.tone?.(value), removeLabel: removing(one.label(value)), onToggle: () => change(one.toggle(value)) })),
  clearLabel: t('boards.filterRemove', { name: one.name }), onClear: () => change(one.clear),
});

/** What can still be filtered on, under the name of each thing: the values it does not have yet. */
const groupOf = <V>(one: Filtered<V>, change: Change): { title: string; choices: MenuChoice[] } =>
  ({ title: one.name, choices: one.values.filter((value) => !one.chosen.includes(value)).map((value) => ({ label: one.chip(value, false), onPick: () => change(one.toggle(value)) })) });

/** Once something is filtered: the way back to everything, when several things are; and the way to keep it as a board, which then asks for its name. */
const kept = (filter: BoardFilter, set: number, show: (filter: BoardFilter) => void): Child => isFiltered(filter) && [
  set > 1 && Button(t('boards.filterClearAll'), { variant: 'ghost', onClick: () => show({}) }),
  Button(t('boards.keep'), { title: t('boards.keepHint'), onClick: () => goTo(`#/boards/new?${new URLSearchParams(filterQuery(filter))}`) }),
];

/** One thing the process can be filtered on, ready for the line: whether it is set, its entry when it is, and what it still offers. */
interface Thing {
  set: boolean;
  entry: FilterEntry;
  group: { title: string; choices: MenuChoice[] };
}

const thing = <V>(one: Filtered<V>, change: Change): Thing => ({ set: one.chosen.length > 0, entry: entryOf(one, change), group: groupOf(one, change) });

const attributes = (system: boolean, filter: BoardFilter, change: Change): Thing[] =>
  session.attributes.filter((a) => a.system === system && a.values.length).map((a) => thing(valuesOf(a, filter), change));

/** Everything the process can be filtered on: where a thread stands, the mailboxes when there are several, the attributes of the organisation that have values, who wrote last. */
const everything = (all: Mailbox[], filter: BoardFilter, change: Change): Thing[] => [
  ...attributes(true, filter, change),
  ...(all.length > 1 ? [thing(mailboxes(all, filter), change)] : []),
  ...attributes(false, filter, change),
];

/** The words of the switch: shorter than those of a card, which stand alone; these stand side by side under the name of what they filter. A reply being written is said as its card says it. */
const SWITCH: Record<Turn, string> = { '': 'boards.filterEitherWord', theirs: 'boards.filterTheirs', ours: 'boards.filterOurs', drafting: 'mailbox.thread.drafting' };

/** Whose turn it is as a switch, where there is room for it: everyone, them, us, and a reply being written where one is. It is the first of the filters, and the only one there before it is set. */
const lastWordSwitch = (filter: BoardFilter, threads: ThreadSummary[], change: Change): HTMLElement =>
  Segmented(turnsOffered(turnSaid(filter), threads).map((turn) => ({ value: turn, label: t(SWITCH[turn]) })), {
    current: turnSaid(filter), label: t('boards.lastWord'),
    onChoose: (turn) => change((f) => withTurn(f, turn as Turn)),
  });

/** The filters of the process, beside its title: those that are set, then the menu of the others. However many attributes there are, the line holds what is filtered and nothing else. */
export function processFilters({ definition: { origin, filter } }: BoardOnScreen, threads: ThreadSummary[], all: Mailbox[]): HTMLElement {
  // The address alone is changed: the page of the new one is then shown once, and the menu a value was chosen in is closed: one value is what is wanted most often, and another is a press away.
  const show = (next: BoardFilter): void => void (location.hash = boardHref(origin, '', undefined, null, filterQuery(tidied(next))));
  const change: Change = (to) => show(to(filter));
  const wide = matchMedia('(min-width: 1100px)').matches;
  const things = [...everything(all, filter, change), ...(wide ? [] : [thing(lastWords(filter, threads), change)])];
  const shown = things.filter((one) => one.set);
  const set = shown.length + (wide && turnSaid(filter) ? 1 : 0);
  const others = things.filter((one) => !shown.includes(one)).map((one) => one.group);
  const add = others.length > 0 && GroupedMenu(t(wide ? 'boards.filterMore' : 'boards.filter'), others, { variant: 'ghost', size: 'medium' });
  return FilterBar({ label: t('boards.filters'), first: wide && lastWordSwitch(filter, threads, change), entries: shown.map((one) => one.entry), add, actions: kept(filter, set, show) });
}
