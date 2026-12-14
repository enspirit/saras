// The conditions of a board a member kept, said beside its title as a reminder of what it shows: each as the form of the board
// says it, what it is on, how, and its values. The process says its filter with the filters themselves (process-filters.ts).

import type { Attribute } from '../../shared/attribute.ts';
import type { BoardFilter, ReversibleConditions } from '../../shared/board.ts';
import type { Mailbox } from '../../shared/mailbox.ts';
import { t } from '../i18n.ts';
import { session } from '../session.ts';
import { attributeName } from './attribute-names.ts';
import { chipFor } from './attribute-values.ts';
import type { BoardOnScreen } from './boards-on-screen.ts';
import { ValueChip } from '../ui/atoms/value-chip.ts';
import type { Child } from '../ui/dom.ts';
import { ValueList } from '../ui/molecules/attribute-bar.ts';
import { FilterSummary } from '../ui/molecules/filter-bar.ts';
import type { FilterSaid } from '../ui/molecules/filter-bar.ts';

/** What a board is said among: the attributes of the organisation, and the mailboxes the member sees. */
interface Among {
  attributes: Attribute[];
  mailboxes: Mailbox[];
}

const plain = (text: string, title?: string): HTMLSpanElement => ValueChip(text, { small: true, plain: true, title });

/** The condition on one attribute, with the values it still has; none when the attribute is gone. */
function onAttribute(key: string, values: string[], attributes: Attribute[], verb?: string): FilterSaid[] {
  const attribute = attributes.find((a) => a.key === key);
  return attribute ? [{ name: attributeName(attribute), verb, value: ValueList(values.map((value) => chipFor(attribute, value, true))) }] : [];
}

/** A mailbox by the name before its domain, its address as a tooltip; by its number, when the member does not see it. */
const mailboxSaid = (id: number, mailboxes: Mailbox[]): HTMLSpanElement => ((email) => plain(email?.split('@')[0] ?? `#${id}`, email))(mailboxes.find((m) => m.id === id)?.email);

/** The conditions that are said both ways: as what a thread is (`not` false), or as what it is not. */
function reversible(side: ReversibleConditions, { attributes, mailboxes }: Among, not: boolean): FilterSaid[] {
  const is = not ? t('boards.isNot') : undefined;
  const contains = t(not ? 'boards.containsNot' : 'boards.contains');
  return [
    ...Object.entries(side.attributes ?? {}).flatMap(([key, values]) => onAttribute(key, values, attributes, is)),
    ...(side.mailbox ? [{ name: t('boards.mailbox'), verb: is, value: ValueList(side.mailbox.map((id) => mailboxSaid(id, mailboxes))) }] : []),
    ...(side.from ? [{ name: t('boards.from'), verb: contains, value: plain(side.from) }] : []),
    ...(side.keywords ? [{ name: t('boards.keywords'), verb: contains, value: plain(side.keywords) }] : []),
  ];
}

/** The conditions said one way only: how recent, with attachments or without, who wrote last, whether a reply is being written. */
const facts = ({ received, attachment, lastWord, drafting }: BoardFilter): FilterSaid[] => [
  ...(received ? [{ name: t('boards.received'), verb: t('boards.receivedIn'), value: plain(t('boards.receivedWithin', { days: received })) }] : []),
  ...(attachment !== undefined ? [{ name: t('boards.attachment'), value: plain(t(attachment ? 'boards.attachmentWith' : 'boards.attachmentWithout')) }] : []),
  ...(lastWord ? [{ name: t('boards.lastWord'), value: plain(t(`mailbox.thread.${lastWord}`)) }] : []),
  ...(drafting !== undefined ? [{ name: t('boards.drafting'), verb: t('boards.is'), value: plain(t(drafting ? 'boards.draftingYes' : 'boards.draftingNo')) }] : []),
];

/** Every condition of a filter, in the order the form of a board offers them, then what a thread must not be. */
export const filterSaid = (filter: BoardFilter, among: Among): FilterSaid[] => [...reversible(filter, among, false), ...facts(filter), ...reversible(filter.except ?? {}, among, true)];

/** The reminder of what a board a member kept shows, on one line, nothing for one that has no condition, or for one the workflow gives. */
export function conditionsSaid(board: BoardOnScreen, mailboxes: Mailbox[]): HTMLElement | null {
  const { origin, filter } = board.definition;
  const said = 'board' in origin ? filterSaid(filter, { attributes: session.attributes, mailboxes }) : [];
  return said.length ? FilterSummary({ label: t('boards.conditionsSaid'), said }) : null;
}
