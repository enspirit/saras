// The filters of the process, beside its title: one button that says how many things are filtered on and opens them
// all. Its process comes first: where a thread stands, who wrote last, what is read, the mailboxes; then the values of each attribute
// of the organisation. Several values of one of them may be chosen, any of which will do. Each choice is kept in the
// address, and the kanban is read again as filtered. What is filtered is a click from a board. What the member adds to a board's own
// filter, or changes of it, is theirs: it follows them onto the other boards until they remove it (filters-kept.ts, decision 0118).

import { STATUS } from '../../shared/attribute.ts';
import type { Attribute, AttributeValue } from '../../shared/attribute.ts';
import type { BoardFilter } from '../../shared/board.ts';
import type { Mailbox } from '../../shared/mailbox.ts';
import { t } from '../i18n.ts';
import { showPage } from '../navigation.ts';
import { session } from '../session.ts';
import { attributeName, valueLabel } from './attribute-names.ts';
import { chipOf } from './attribute-values.ts';
import { boardHref } from './board-addresses.ts';
import type { BoardOnScreen } from './boards-on-screen.ts';
import { attributeThing, overridden } from './filter-scope.ts';
import { keepingOf } from './filter-keeping.ts';
import { forgetScope, ownAndFixed, rescope } from './filters-kept.ts';
import { READING_NAMES, filterSaidBy, readingSaid, turnSaid, withReading, withTurn } from './process-filter.ts';
import type { Reading, Turn } from './process-filter.ts';
import { TURNS, nothingIn } from './last-word.ts';
import { ValueChip } from '../ui/atoms/value-chip.ts';
import type { Tone } from '../ui/atoms/value-chip.ts';
import type { Child } from '../ui/dom.ts';
import { FilterButton } from '../ui/molecules/filter-bar.ts';
import type { FilterKept, FilterSection } from '../ui/molecules/filter-bar.ts';

/** A change of the filter: what it becomes. */
export type Change = (to: (filter: BoardFilter) => BoardFilter) => void;

/** The filter without what says nothing: an attribute or the mailboxes left with no value. */
export function tidied({ attributes = {}, mailbox, ...others }: BoardFilter): BoardFilter {
  const named = Object.entries(attributes).filter(([, values]) => values.length);
  return { ...others, ...(mailbox?.length ? { mailbox } : {}), ...(named.length ? { attributes: Object.fromEntries(named) } : {}) };
}

/** A list with one more, or without it when it was there. */
const toggled = <T>(list: readonly T[] = [], one: T): T[] => (list.includes(one) ? list.filter((other) => other !== one) : [...list, one]);

/** One thing the process is filtered on: what it is named, the values it can take and those chosen, and how a filter is changed by one of them, or left without it. */
interface Filtered<V> {
  /** The thing it is, as the member's filters name it (filter-scope.ts). */
  thing: string;
  name: string;
  values: V[];
  chosen: V[];
  label: (value: V) => string;
  chip: (value: V, small: boolean) => Child;
  tone?: (value: V) => Tone | undefined;
  toggle: (value: V) => (filter: BoardFilter) => BoardFilter;
}

const mailboxes = (all: Mailbox[], filter: BoardFilter): Filtered<Mailbox> => ({
  thing: 'mailbox', name: t('boards.mailbox'), values: all, chosen: all.filter((m) => filter.mailbox?.includes(m.id)),
  label: (m) => m.email,
  chip: (m, small) => (small ? ValueChip(m.email.split('@')[0] ?? m.email, { small, plain: true, title: m.email }) : m.email),
  toggle: (m) => (f) => ({ ...f, mailbox: toggled<number>(f.mailbox, m.id) as BoardFilter['mailbox'] }),
});

const valuesOf = (attribute: Attribute, filter: BoardFilter): Filtered<AttributeValue> => ({
  thing: attributeThing(attribute.key), name: attributeName(attribute), values: attribute.values, chosen: attribute.values.filter((v) => (filter.attributes?.[attribute.key] as string[] | undefined)?.includes(v.key)),
  label: (v) => valueLabel(attribute, v),
  chip: (v, small) => chipOf(attribute, v, small),
  tone: (v) => v.color,
  toggle: (v) => (f) => ({ ...f, attributes: { ...f.attributes, [attribute.key]: toggled<string>(f.attributes?.[attribute.key], v.key) } as BoardFilter['attributes'] }),
});

/** Whose turn it is, said with the words a card says it with: them, us, or a reply being written, one at a time. */
const lastWords = (turns: Turn[], filter: BoardFilter): Filtered<Turn> => ({
  thing: 'turn', name: t('boards.filterWhoWrote'), values: turns, chosen: turnSaid(filter) ? [turnSaid(filter)] : [],
  label: (turn) => t(`mailbox.thread.${turn}`),
  chip: (turn, small) => (small ? ValueChip(t(`mailbox.thread.${turn}`), { small, plain: true }) : t(`mailbox.thread.${turn}`)),
  toggle: (turn) => (f) => withTurn(f, turnSaid(f) === turn ? '' : turn),
});

/** Whether a conversation was read, one at a time: unread while one of its emails is, read otherwise (decision 0155). */
const readings = (filter: BoardFilter): Filtered<Exclude<Reading, ''>> => ({
  thing: 'reading', name: t('boards.filterReading'), values: ['unread', 'read'], chosen: (['unread', 'read'] as const).filter((reading) => reading === readingSaid(filter)),
  label: (reading) => t(READING_NAMES[reading]),
  chip: (reading) => t(READING_NAMES[reading]),
  toggle: (reading) => (f) => withReading(f, readingSaid(f) === reading ? '' : reading),
});

/** One thing filtered on as a section of the menu: its values, those chosen ticked, each changing the filter when it is pressed. */
const sectionOf = <V>(one: Filtered<V>, change: Change, group: string): FilterSection => ({
  key: one.name, name: one.name, group,
  choices: one.values.map((value) => ({ label: one.chip(value, false), words: one.label(value), chosen: one.chosen.includes(value), onToggle: () => change(one.toggle(value)) })),
});

/** One thing the process can be filtered on: whether it is set, and its section. */
interface Thing {
  of: string;
  section: FilterSection;
}

const thing = <V>(one: Filtered<V>, change: Change, group: string): Thing => ({ of: one.thing, section: sectionOf(one, change, group) });

const attributes = (system: boolean, filter: BoardFilter, change: Change, group: string, step = false): Thing[] =>
  session.attributes.filter((a) => a.system === system && a.values.length && !(step && a.key === STATUS)).map((a) => thing(valuesOf(a, filter), change, group));

/** What a filter can say of whose turn it is, and whether the list of a step says the step itself. */
export interface Offered {
  turns: Turn[];
  step?: boolean;
}

/**
 * Everything a filter can be on, its process first: where a thread stands, but on the list of a step, which says it; who wrote
 * last; what is read; the mailboxes when there are several. Then the attributes of the organisation that have values.
 */
function everything(filter: BoardFilter, all: Mailbox[], change: Change, { turns, step = false }: Offered): Thing[] {
  const process = t('boards.groupProcess');
  return [
    ...attributes(true, filter, change, process, step),
    thing(lastWords(turns, filter), change, process),
    thing(readings(filter), change, process),
    ...(all.length > 1 ? [thing(mailboxes(all, filter), change, process)] : []),
    ...attributes(false, filter, change, t('boards.groupAttributes')),
  ];
}

/** The sections of the menu of the filters, for a filter changed as `change` says. */
export const filterSections = (filter: BoardFilter, all: Mailbox[], change: Change, offered: Offered): FilterSection[] =>
  everything(filter, all, change, offered).map((one) => one.section);

/** What the menu of the filters of a board keeps while its page is drawn again: whether it is open, the sections folded or unfolded, what is searched. Another board starts afresh. */
let kept: { of: string; menu: FilterKept } = { of: '', menu: { open: false, unfolded: new Map(), search: '' } };

const keptFor = ({ definition }: BoardOnScreen): FilterKept => {
  const of = JSON.stringify(definition.origin);
  if (kept.of !== of) kept = { of, menu: { open: false, unfolded: new Map(), search: '' } };
  return kept.menu;
};

/** What the cross of the button does: the member's filters go, on every board, and this one shows its own filter again. */
const clearing = (board: BoardOnScreen, search: string) => (): void => {
  const href = boardHref(board.definition.origin, search);
  forgetScope();
  if (location.hash === href) showPage();
  else location.hash = href;
};

/** Where the button is: among the icons at the end of the head of a board, as a glyph (`list`), whose address says the step, and which is searched. */
export interface FiltersWhere {
  list?: boolean;
  search?: string;
}

/** How a board is shown filtered otherwise: the address alone is changed, the page of the new one is then shown, and the menu opens again as it was left. */
const showing = (board: BoardOnScreen, search: string) => (next: BoardFilter): void => {
  const { definition, kept: own } = board;
  rescope(board, tidied(next));
  location.hash = boardHref(definition.origin, search, undefined, null, filterSaidBy({ ...definition, filter: tidied(next) }, own?.filter));
};

/** The button of the filters, which says how many things are filtered on: every choice is kept in the address, the board shown again as filtered, as searched. */
export function filterButton(board: BoardOnScreen, all: Mailbox[], { list = false, search = '' }: FiltersWhere = {}): HTMLElement {
  const { origin, filter } = board.definition;
  const show = showing(board, search);
  const change: Change = (to) => show(to(filter));
  const step = 'step' in origin && origin.step !== 'all';
  const sections = filterSections(filter, all, change, { turns: TURNS.filter((turn) => turn && !nothingIn(board, turn)), step });
  const { own, fixed } = ownAndFixed(board);
  return FilterButton({
    label: t('boards.filter'), count: Object.keys(overridden(own, filter, fixed)).length, clearLabel: t('boards.filterClearYours'), iconOnly: list,
    onClear: clearing(board, search), resetLabel: t('boards.filterReset'), applyLabel: t('boards.filterApply'),
    searchLabel: t('boards.filterSearch'), searchClearLabel: t('mailbox.searchClear'), sections, kept: keptFor(board), keeping: keepingOf(board),
  });
}
