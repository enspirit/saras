// What a board shows, in its form: the menu of the filters, the same as on the board, and under it what the filter keeps, line by
// line, in the order of that menu. Each change is the form's until it is saved, and what the board shows follows it.

import type { Attribute } from '../../shared/attribute.ts';
import type { BoardFilter } from '../../shared/board.ts';
import type { Mailbox } from '../../shared/mailbox.ts';
import { t } from '../i18n.ts';
import { attributeName } from './attribute-names.ts';
import { chipOf } from './attribute-values.ts';
import { TURNS } from './last-word.ts';
import { filterSections, tidied } from './process-filters.ts';
import type { Change } from './process-filters.ts';
import { READING_NAMES, readingSaid, turnSaid } from './process-filter.ts';
import { ValueChip, ValueChips } from '../ui/atoms/value-chip.ts';
import type { Child } from '../ui/dom.ts';
import { Facts } from '../ui/molecules/facts.ts';
import { Block, Field } from '../ui/molecules/field.ts';
import { FilterButton } from '../ui/molecules/filter-bar.ts';
import type { FilterKept } from '../ui/molecules/filter-bar.ts';
import { Actions } from '../ui/molecules/form.ts';
import { Live } from '../ui/molecules/split-panel.ts';

/** One thing the filter keeps: its name, and the values any of which will do. */
type Line = [string, Child[]];

const valuesOf = (attribute: Attribute, filter: BoardFilter): Line[] => {
  const keys: readonly string[] = filter.attributes?.[attribute.key] ?? [];
  const chips = attribute.values.filter((v) => keys.includes(v.key)).map((v) => chipOf(attribute, v));
  return chips.length ? [[attributeName(attribute), chips]] : [];
};

const turnOf = (filter: BoardFilter): Line[] => {
  const turn = turnSaid(filter);
  return turn ? [[t('boards.filterWhoWrote'), [ValueChip(t(`mailbox.thread.${turn}`), { plain: true })]]] : [];
};

const readingOf = (filter: BoardFilter): Line[] => {
  const reading = readingSaid(filter);
  return reading ? [[t('boards.filterReading'), [ValueChip(t(READING_NAMES[reading]), { plain: true })]]] : [];
};

const mailboxesOf = (mailboxes: Mailbox[], filter: BoardFilter): Line[] => {
  const chips = mailboxes.filter((m) => filter.mailbox?.includes(m.id)).map((m) => ValueChip(m.email, { plain: true }));
  return chips.length ? [[t('boards.mailbox'), chips]] : [];
};

/** The lines of a filter, in the order of its menu; none when it keeps every conversation. */
const linesOf = (filter: BoardFilter, attributes: Attribute[], mailboxes: Mailbox[]): Line[] => [
  ...attributes.filter((a) => a.system).flatMap((a) => valuesOf(a, filter)),
  ...turnOf(filter),
  ...readingOf(filter),
  ...mailboxesOf(mailboxes, filter),
  ...attributes.filter((a) => !a.system).flatMap((a) => valuesOf(a, filter)),
];

/** What a filter keeps, a line per thing it is on; nothing when it keeps every conversation, which the button of the filters says. */
const said = (lines: Line[]): HTMLElement | null => (lines.length ? Field(null, Facts(lines.map(([name, chips]) => [name, ValueChips(chips)]))) : null);

/** The button of the filters, as on a board, with its menu over a filter the form keeps. */
const button = (filter: BoardFilter, mailboxes: Mailbox[], count: number, kept: FilterKept, change: Change): HTMLElement => FilterButton({
  label: t('boards.filter'), count, clearLabel: t('boards.filterClear'), onClear: () => change(() => ({})),
  resetLabel: t('boards.filterReset'), applyLabel: t('boards.filterApply'), searchLabel: t('boards.filterSearch'), searchClearLabel: t('mailbox.searchClear'),
  sections: filterSections(filter, mailboxes, change, { turns: TURNS.filter(Boolean) }), kept,
});

/** The filter of a board, changed in its form: drawn again at each change, which `onChange` is told of. */
export function filterFields(initial: BoardFilter, attributes: Attribute[], mailboxes: Mailbox[], onChange: (filter: BoardFilter) => void): { element: HTMLElement; filter: () => BoardFilter } {
  let filter = initial;
  const kept: FilterKept = { open: false, unfolded: new Map(), search: '' };
  const live = Live();
  const change: Change = (to) => ((filter = tidied(to(filter))), draw(), onChange(filter));
  const draw = (): void => {
    const lines = linesOf(filter, attributes, mailboxes);
    live.show(Block(Actions(button(filter, mailboxes, lines.length, kept, change))), said(lines));
  };
  draw();
  // A search of the menu is not the form's: Enter there does not save the board.
  live.element.addEventListener('keydown', (event) => event.key === 'Enter' && event.target instanceof HTMLInputElement && event.preventDefault());
  return { element: live.element, filter: () => filter };
}
