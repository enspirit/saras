// The filters of the process, beside its title: the mailboxes, the values of each attribute of the organisation, who wrote
// last. Several values of one of them may be chosen, any of which will do. Each choice is kept in the address, and the kanban is
// read again as filtered. What is filtered is a click from a board.

import type { Attribute } from '../../shared/attribute.ts';
import { LAST_WORDS } from '../../shared/board.ts';
import type { BoardFilter } from '../../shared/board.ts';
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
import type { Child } from '../ui/dom.ts';
import { ValueList } from '../ui/molecules/attribute-bar.ts';
import { FilterBar } from '../ui/molecules/filter-bar.ts';
import type { FilterEntry } from '../ui/molecules/filter-bar.ts';

/** A change of the filter: what it becomes. Told with the name of the filter it is made from, whose menu stays open for another value. */
type Change = (from: string, to: (filter: BoardFilter) => BoardFilter) => void;

/** The filter whose menu is opened again once the kanban is drawn as filtered. */
let reopened = '';

/** The filter without what says nothing: an attribute or the mailboxes left with no value. */
function tidied({ attributes = {}, mailbox, ...others }: BoardFilter): BoardFilter {
  const named = Object.entries(attributes).filter(([, values]) => values.length);
  return { ...others, ...(mailbox?.length ? { mailbox } : {}), ...(named.length ? { attributes: Object.fromEntries(named) } : {}) };
}

/** A list with one more, or without it when it was there. */
const toggled = <T>(list: readonly T[] = [], one: T): T[] => (list.includes(one) ? list.filter((other) => other !== one) : [...list, one]);

const removing = (label: string): string => t('boards.removeValue', { label });

function onMailbox(mailboxes: Mailbox[], filter: BoardFilter, change: Change): FilterEntry {
  const name = t('boards.mailbox');
  const chosen = mailboxes.filter((m) => filter.mailbox?.includes(m.id));
  return {
    name, open: reopened === name,
    value: chosen.length ? ValueList(chosen.map((m) => ValueChip(m.email.split('@')[0] ?? m.email, { small: true, plain: true, title: m.email }))) : null,
    choices: mailboxes.map((m) => ({ label: m.email, chosen: chosen.includes(m), removeLabel: removing(m.email), onToggle: () => change(name, (f) => ({ ...f, mailbox: toggled<number>(f.mailbox, m.id) as BoardFilter['mailbox'] })) })),
  };
}

function onAttribute(attribute: Attribute, filter: BoardFilter, change: Change): FilterEntry {
  const name = attributeName(attribute);
  const has: string[] = filter.attributes?.[attribute.key] ?? [];
  const chosen = attribute.values.filter((v) => has.includes(v.key));
  const toggle = (key: string) => (f: BoardFilter): BoardFilter => ({ ...f, attributes: { ...f.attributes, [attribute.key]: toggled<string>(f.attributes?.[attribute.key], key) } as BoardFilter['attributes'] });
  return {
    name, open: reopened === name,
    value: chosen.length ? ValueList(chosen.map((v) => chipOf(attribute, v, true))) : null,
    choices: attribute.values.map((v) => ({ label: chipOf(attribute, v), chosen: chosen.includes(v), tone: v.color, removeLabel: removing(valueLabel(attribute, v)), onToggle: () => change(name, toggle(v.key)) })),
  };
}

/** Who wrote last, said with the words a card says it with: them, us, or either while none is chosen. */
function onLastWord(filter: BoardFilter, change: Change): FilterEntry {
  const said = (word: (typeof LAST_WORDS)[number]): string => t(`mailbox.thread.${word}`);
  return {
    name: t('boards.lastWord'),
    value: filter.lastWord ? ValueChip(said(filter.lastWord), { small: true, plain: true }) : null,
    choices: LAST_WORDS.map((word) => ({ label: said(word), chosen: filter.lastWord === word, removeLabel: removing(said(word)), onToggle: () => change('', ({ lastWord, ...others }) => (lastWord === word ? others : { ...others, lastWord: word })) })),
  };
}

/** Once something is filtered: the way back to everything, and the way to keep it as a board, which then asks for its name. */
const kept = (filter: BoardFilter, show: (filter: BoardFilter) => void): Child => isFiltered(filter) && [
  Button(t('boards.filterClear'), { variant: 'ghost', size: 'small', icon: 'x', iconOnly: true, onClick: () => show({}) }),
  Button(t('boards.keep'), { size: 'small', title: t('boards.keepHint'), onClick: () => goTo(`#/boards/new?${new URLSearchParams(filterQuery(filter))}`) }),
];

/** The filters of the process, beside its title. */
export function processFilters({ definition: { origin, filter } }: BoardOnScreen, mailboxes: Mailbox[]): HTMLElement {
  // The address alone is changed: the page of the new one is then shown once, and the menu a value was chosen in opens again on it.
  const show = (next: BoardFilter): void => void (location.hash = boardHref(origin, '', undefined, null, filterQuery(tidied(next))));
  const change: Change = (from, to) => ((reopened = from), show(to(filter)));
  const entries = [
    ...(mailboxes.length > 1 ? [onMailbox(mailboxes, filter, change)] : []),
    ...session.attributes.filter((a) => !a.system && a.values.length).map((a) => onAttribute(a, filter, change)),
    onLastWord(filter, change),
  ];
  reopened = '';
  return FilterBar({ label: t('boards.filters'), entries, actions: kept(filter, show) });
}
