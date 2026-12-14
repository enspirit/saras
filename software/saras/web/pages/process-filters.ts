// The filters of the process, beside its title: on a large screen who wrote last, as a switch; since when; then one button
// that says how many things are filtered on and opens them all. It is filtered on where a thread stands, the mailboxes,
// the values of each attribute of the organisation, who wrote last. Several values of one of them may be chosen, any of
// which will do. Each choice is kept in the address, and the kanban is read again as filtered. What is filtered is a
// click from a board.

import { STATUS } from '../../shared/attribute.ts';
import type { Attribute, AttributeValue } from '../../shared/attribute.ts';
import type { BoardFilter } from '../../shared/board.ts';
import type { Mailbox } from '../../shared/mailbox.ts';
import { t } from '../i18n.ts';
import { editBoard } from '../api/boards.ts';
import { goTo } from '../navigation.ts';
import { run } from '../operation.ts';
import { refreshBoards, session } from '../session.ts';
import { attributeName, valueLabel } from './attribute-names.ts';
import { chipOf } from './attribute-values.ts';
import { boardHref } from './board-addresses.ts';
import type { BoardOnScreen } from './boards-on-screen.ts';
import { filterQuery, filterSaidBy, isFiltered, sameFilter, turnOf, turnSaid, withTurn } from './process-filter.ts';
import type { Turn } from './process-filter.ts';
import { TURNS, nothingIn } from './list-last-word.ts';
import { sinceControl } from './since.ts';
import { Button } from '../ui/atoms/button.ts';
import { Muted, Small } from '../ui/atoms/text.ts';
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
const lastWords = (board: BoardOnScreen, filter: BoardFilter): Filtered<Turn> => ({
  name: t('boards.lastWord'), values: TURNS.filter((turn) => turn && !nothingIn(board, turn)), chosen: turnSaid(filter) ? [turnSaid(filter)] : [],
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

const attributes = (system: boolean, filter: BoardFilter, change: Change, step = false): Thing[] =>
  session.attributes.filter((a) => a.system === system && a.values.length && !(step && a.key === STATUS)).map((a) => thing(valuesOf(a, filter), change));

/** Everything the process can be filtered on: where a thread stands, but on the list of a step, which says it; the mailboxes when there are several, the attributes of the organisation that have values. */
const everything = (all: Mailbox[], filter: BoardFilter, change: Change, step: boolean): Thing[] => [
  ...attributes(true, filter, change, step),
  ...(all.length > 1 ? [thing(mailboxes(all, filter), change)] : []),
  ...attributes(false, filter, change),
];

/** The words of the switch: shorter than those of a card, which stand alone; these stand side by side under the name of what they filter. */
const SWITCH: Record<Turn, string> = { '': 'boards.filterEitherWord', theirs: 'boards.filterTheirs', ours: 'boards.filterOurs', drafting: 'boards.filterDrafting' };

/** Whose turn it is as a switch, where there is room for it: everyone, them, us, and a reply being written. */
const lastWordSwitch = (board: BoardOnScreen, filter: BoardFilter, change: Change): HTMLElement =>
  Segmented(TURNS.map((turn) => ({ value: turn, label: t(SWITCH[turn]), disabled: nothingIn(board, turn) })), {
    current: turnSaid(filter), label: t('boards.lastWord'),
    onChoose: (turn) => change((f) => withTurn(f, turn as Turn)),
  });

/** What the menu of the filters of a board keeps while its page is drawn again: whether it is open, the sections unfolded, what is searched. Another board starts afresh. */
let kept: { of: string; menu: FilterKept } = { of: '', menu: { open: false, unfolded: new Set(), search: '' } };

const keptFor = ({ definition }: BoardOnScreen): FilterKept => {
  const of = JSON.stringify(definition.origin);
  if (kept.of !== of) kept = { of, menu: { open: false, unfolded: new Set(), search: '' } };
  return kept.menu;
};

/** The conditions of a filter that its menu does not say, which the form of a board does: who wrote it, its words, how recent, its attachments, what it must not be. */
const othersIn = (filter: BoardFilter): number => (['from', 'keywords', 'received', 'attachment', 'except'] as const).filter((key) => filter[key] !== undefined).length;

/** A board kept, filtered otherwise on screen, keeps that filter: it is shown again as kept. */
async function save({ kept: board }: BoardOnScreen, filter: BoardFilter): Promise<void> {
  if (!board) return;
  await run(editBoard, board.id, { name: board.name, shared: board.shared, mode: board.mode, filter });
  await refreshBoards();
  location.hash = boardHref({ board: board.id });
}

/** At the foot of the menu of a board kept: how many of its conditions only its form says; once filtered otherwise, the way to keep that, on this board when the member manages it, or as a new one. */
function keptFoot(board: BoardOnScreen, filter: BoardFilter, edited: boolean): Child[] {
  const others = othersIn(filter);
  return [
    others > 0 && Small(Muted(t('boards.filterOthers', { count: others }))),
    edited && board.canManage && Button(t('boards.filterSave'), { size: 'small', variant: 'primary', onClick: () => void save(board, filter) }),
    edited && keeping(filter),
  ].filter(Boolean);
}

/** What the cross of the button does: every filter goes but whose turn it is where a switch says it; on a board kept, filtered otherwise, its own filter comes back. */
function clearing(board: BoardOnScreen, turnApart: boolean, edited: boolean, show: (next: BoardFilter) => void, search: string): (() => void) | undefined {
  const { origin, filter } = board.definition;
  if (!board.kept) return () => show(turnApart ? turnOf(filter) : {});
  return edited ? () => void (location.hash = boardHref(origin, search)) : undefined;
}

/** Where the button is: beside the title of a kanban, or small beside the search of a list, whose switch says whose turn it is and whose address the step, and which is searched. */
export interface FiltersWhere {
  list?: boolean;
  search?: string;
}

/** How a board is shown filtered otherwise: the address alone is changed, the page of the new one is then shown, and the menu opens again as it was left. */
const showing = ({ definition, kept: own }: BoardOnScreen, search: string) => (next: BoardFilter): void =>
  void (location.hash = boardHref(definition.origin, search, undefined, null, filterSaidBy({ ...definition, filter: tidied(next) }, own?.filter)));

/** The button of the filters, which says how many things are filtered on: every choice is kept in the address, the board shown again as filtered, as searched. */
export function filterButton(board: BoardOnScreen, all: Mailbox[], { list = false, search = '' }: FiltersWhere = {}): HTMLElement {
  const { origin, filter } = board.definition;
  const show = showing(board, search);
  const change: Change = (to) => show(to(filter));
  const turnApart = list || wide();
  const step = 'step' in origin && origin.step !== 'all';
  const things = [...everything(all, filter, change, step), ...(turnApart ? [] : [thing(lastWords(board, filter), change)])];
  const edited = board.kept !== undefined && !sameFilter(board.kept.filter, filter);
  const foot = board.kept ? keptFoot(board, filter, edited) : [keeping(filter)].filter(Boolean);
  return FilterButton({
    label: t('boards.filter'), count: things.filter((one) => one.set).length + othersIn(filter), clearLabel: t(board.kept ? 'boards.filterBack' : 'boards.filterClearAll'), small: list,
    onClear: clearing(board, turnApart, edited, show, search), searchLabel: t('boards.filterSearch'), searchClearLabel: t('mailbox.searchClear'), sections: things.map((one) => one.section), kept: keptFor(board), foot: foot.length ? foot : undefined,
  });
}

/** Whether there is room for the switch of whose turn it is beside the title of a kanban. */
const wide = (): boolean => matchMedia('(min-width: 1100px)').matches;

/** The filters of a kanban, beside its title: whose turn it is as a switch where there is room, since when, then the button of the filters. */
export function processFilters(board: BoardOnScreen, all: Mailbox[]): HTMLElement {
  const change: Change = (to) => showing(board, '')(to(board.definition.filter));
  return FilterBar({ label: t('boards.filters'), first: [wide() && lastWordSwitch(board, board.definition.filter, change), sinceControl()], filters: filterButton(board, all) });
}
