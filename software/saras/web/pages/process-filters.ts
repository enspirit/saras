// The filters over the kanban of the process: a mailbox, a value of each attribute of the organisation, who wrote last. Each
// choice is kept in the address, and the kanban is read again as filtered. What is filtered is a click from a board.

import type { Attribute } from '../../shared/attribute.ts';
import { LAST_WORDS } from '../../shared/board.ts';
import type { BoardFilter, LastWord } from '../../shared/board.ts';
import type { Mailbox } from '../../shared/mailbox.ts';
import { t } from '../i18n.ts';
import { goTo } from '../navigation.ts';
import { session } from '../session.ts';
import { attributeName, valueLabel } from './attribute-names.ts';
import { boardHref } from './board-addresses.ts';
import type { BoardOnScreen } from './boards-on-screen.ts';
import { filterQuery, isFiltered } from './process-filter.ts';
import { Button, ButtonLink } from '../ui/atoms/button.ts';
import { Select } from '../ui/atoms/input.ts';
import type { Child } from '../ui/dom.ts';
import { FilterBar } from '../ui/molecules/filter-bar.ts';
import { Segmented } from '../ui/molecules/segmented.ts';

/** A change of the filter: what it becomes. */
type Change = (filter: BoardFilter) => BoardFilter;

/** The filter without what says nothing: an attribute left with no value, a list of attributes left empty. */
function tidied({ attributes = {}, ...others }: BoardFilter): BoardFilter {
  const named = Object.entries(attributes).filter(([, values]) => values.length);
  return named.length ? { ...others, attributes: Object.fromEntries(named) } : others;
}

/** One value among a few, or any: a list to choose from, which says the name of what it filters before each value, so that the one chosen reads alone. */
function oneOf(name: string, options: { value: string; label: string }[], chosen: string, choose: (value: string) => void): HTMLSelectElement {
  const all = [{ value: '', label: t('boards.filterAny', { name }), selected: !chosen }, ...options.map((o) => ({ value: o.value, label: t('boards.filterValue', { name, value: o.label }), selected: o.value === chosen }))];
  const select = Select(all, { 'aria-label': name });
  select.addEventListener('change', () => choose(select.value));
  return select;
}

const onMailbox = (mailboxes: Mailbox[], filter: BoardFilter, change: (to: Change) => void): Child =>
  mailboxes.length > 1 && oneOf(t('boards.mailbox'), mailboxes.map((m) => ({ value: String(m.id), label: m.email })), String(filter.mailbox?.[0] ?? ''),
    (id) => change(({ mailbox: _, ...others }) => (id ? { ...others, mailbox: [Number(id)] } : others)));

const onAttribute = (attribute: Attribute, filter: BoardFilter, change: (to: Change) => void): Child =>
  attribute.values.length > 0 && oneOf(attributeName(attribute), attribute.values.map((v) => ({ value: v.key, label: attribute.kind === 'member' ? v.label : valueLabel(attribute, v) })),
    filter.attributes?.[attribute.key]?.[0] ?? '',
    (key) => change((f) => ({ ...f, attributes: { ...f.attributes, [attribute.key]: key ? [key] : [] } as BoardFilter['attributes'] })));

/** Who wrote last, said with the words a card says it with. */
const onLastWord = (filter: BoardFilter, change: (to: Change) => void): Child =>
  Segmented([{ value: '', label: t('boards.filterEitherWord') }, ...LAST_WORDS.map((word) => ({ value: word, label: t(`mailbox.thread.${word}`) }))], {
    current: filter.lastWord ?? '', label: t('boards.lastWord'),
    onChoose: (word) => change(({ lastWord: _, ...others }) => (word ? { ...others, lastWord: word as LastWord } : others)),
  });

/** Once something is filtered: the way back to everything, and the way to keep it as a board, which then asks for its name. */
const kept = (filter: BoardFilter, show: (filter: BoardFilter) => void): Child => isFiltered(filter) && [
  Button(t('boards.filterClear'), { variant: 'ghost', size: 'small', icon: 'x', onClick: () => show({}) }),
  ButtonLink(t('boards.keep'), { href: `#/boards/new?${new URLSearchParams(filterQuery(filter))}`, title: t('boards.keepHint') }),
];

/** The filters of the process, over its kanban; a board a member kept, or one of a step, has none: its filter is its definition. */
export function processFilters({ definition: { origin, filter } }: BoardOnScreen, mailboxes: Mailbox[]): Child {
  if (!('step' in origin) || origin.step !== 'all') return null;
  const show = (next: BoardFilter): void => goTo(boardHref(origin, '', undefined, null, filterQuery(tidied(next))));
  const change = (to: Change): void => show(to(filter));
  return FilterBar({
    label: t('boards.filters'),
    controls: [onMailbox(mailboxes, filter, change), session.attributes.filter((a) => !a.system).map((a) => onAttribute(a, filter, change)), onLastWord(filter, change)],
    actions: kept(filter, show),
  });
}
