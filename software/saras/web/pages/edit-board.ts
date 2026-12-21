// Making a board, or changing one, in three parts: the board (its name, how it is shown, who sees it), what it shows (its filter,
// with the menu of the filters of a board), its sub-boards; and beside them what it shows now, following each change, before anything
// is kept. A new one starts from what was filtered where it was kept from (decision 0127).

import type { Attribute } from '../../shared/attribute.ts';
import { BOARD_MODES } from '../../shared/board.ts';
import type { Board, BoardFilter, BoardGiven, BoardMode, BoardSplit, FilterTried } from '../../shared/board.ts';
import type { ThreadSummary } from '../../shared/email.ts';
import { readAttributes } from '../api/attributes.ts';
import { createBoard, deleteBoard, editBoard, readBoards, tryFilter } from '../api/boards.ts';
import { readMailboxes } from '../api/mailboxes.ts';
import { t } from '../i18n.ts';
import { ActionButton, confirmAction, guard, SubmitForm, notify } from './actions.ts';
import { boardHref } from './board-addresses.ts';
import { filterFields } from './board-filter-fields.ts';
import { filterAt, isFiltered } from './process-filter.ts';
import { route } from '../navigation.ts';
import { shell } from './shell.ts';
import { splitFields } from './board-split-fields.ts';
import { entryOfThread } from './thread-entry.ts';
import type { Among } from './thread-entry.ts';
import { isAdmin, refreshBoards } from '../session.ts';
import { Button, ButtonLink } from '../ui/atoms/button.ts';
import { Checkbox, Input, Select } from '../ui/atoms/input.ts';
import { Spacer } from '../ui/atoms/spacer.ts';
import { Text } from '../ui/atoms/text.ts';
import type { Child } from '../ui/dom.ts';
import { ThreadCard } from '../ui/molecules/thread-card.ts';
import { CheckField, Field } from '../ui/molecules/field.ts';
import { Actions, FormSection } from '../ui/molecules/form.ts';
import { PageHeader } from '../ui/molecules/page-header.ts';
import { Live, PartTitle, SplitPanel } from '../ui/molecules/split-panel.ts';
import { FilledPage } from '../ui/organisms/page.ts';
import { run } from '../operation.ts';

/** One thread the filter keeps, as the board will show it, with its values for the organisation's attributes. */
const match = (thread: ThreadSummary, among: Among): HTMLElement => ThreadCard(entryOfThread(thread, among));

/** What the filter shows now: how many threads, and the most recent of them. */
const shown = ({ count, threads }: FilterTried, among: Among): Child => [
  PartTitle(t('boards.matches', { count })),
  threads.map((thread) => match(thread, among)),
  count > threads.length && Text({ muted: true, small: true }, t('boards.moreMatches', { count: count - threads.length })),
];

/** Beside the form, what the filter shows now: asked again a moment after each change, the latest answer winning. */
function preview(among: Among): { element: HTMLElement; show(filter: BoardFilter): void } {
  const live = Live(Text({ muted: true, small: true }, t('common.loading')));
  let asked = 0;
  let timer = 0;
  const ask = async (filter: BoardFilter): Promise<void> => {
    const mine = (asked += 1);
    const tried = await tryFilter(filter).catch(() => null);
    if (tried && mine === asked) live.show(shown(tried, among));
  };
  return { element: live.element, show: (filter) => (window.clearTimeout(timer), void (timer = window.setTimeout(() => void ask(filter), 300))) };
}

/** DeleteBoard, once confirmed: the emails it showed stay where they are. */
const deleteButton = (board: Board): HTMLButtonElement => ActionButton(t('boards.delete'), '…', async () => {
  if (!(await confirmAction(t('boards.confirmDelete', { name: board.name }), t('boards.delete')))) return;
  await run(deleteBoard, board.id);
  await refreshBoards();
  location.hash = '#/';
}, { variant: 'danger' });

/** What the form says of a board beside its conditions: its name, whether it is shared, and how it is shown. */
interface Said {
  name: HTMLInputElement;
  shared: HTMLInputElement;
  mode: HTMLSelectElement;
}

const MODE_LABEL: Record<BoardMode, string> = { list: 'boards.modeList', kanban: 'boards.modeKanban' };

const saidOf = (board: Board | null, mode: BoardMode): Said => ({
  name: Input({ required: true, maxLength: 80, value: board?.name ?? '' }),
  shared: Checkbox({ checked: board?.shared ?? false }),
  mode: Select(BOARD_MODES.map((one) => ({ value: one, label: t(MODE_LABEL[one]), selected: (board?.mode ?? mode) === one }))),
});

/** What the form holds besides its own fields: the board's filter as said, and the fields of its sub-boards. */
interface Parts {
  filter: HTMLElement;
  split: HTMLElement[];
}

/** CreateBoard or EditBoard, then on to the board. */
function boardForm(board: Board | null, { name, shared, mode }: Said, given: () => BoardGiven, { filter, split }: Parts): HTMLFormElement {
  const save = Button(board ? t('common.save') : t('boards.create'), { variant: 'primary', type: 'submit' });
  return SubmitForm(save, '…', async () => {
    const saved = await (board ? run(editBoard, board.id, given()) : run(createBoard, given()));
    notify(t('boards.saved'));
    location.hash = boardHref({ board: saved.id });
  },
    FormSection(t('boards.sectionBoard'), Field(t('boards.name'), name), Field(t('boards.mode'), mode), isAdmin() && CheckField(t('boards.shared'), shared)),
    filter,
    FormSection(t('boards.sectionSplit'), split),
    Actions(save, ButtonLink(t('common.cancel'), { href: board ? boardHref({ board: board.id }) : '#/' }), board && [Spacer(), deleteButton(board)]),
  );
}

/** The split a board is given, when it splits: none is said otherwise. */
const withSplit = (split: BoardSplit | undefined): { split?: BoardSplit } => (split ? { split } : {});

/** The form for a new board, or with `boardId` for one the member manages. */
export const editBoardPage = guard(async (boardId: number | null) => {
  const [boards, attributes, mailboxes] = await Promise.all([readBoards(), readAttributes(), readMailboxes()]);
  const board = boards.find((b) => b.id === boardId && b.canManage) ?? null;
  // A new board may start from what was filtered on the process: its conditions are there already, and it is a kanban as the process is.
  const filtered = board ? {} : filterAt(route().query);
  const said = saidOf(board, isFiltered(filtered) ? 'kanban' : 'list');
  const split = splitFields(board, attributes);
  const beside = preview({ mailboxes, attributes });
  const filter = filterFields(board?.filter ?? filtered, attributes, mailboxes, beside.show);
  const given = (): BoardGiven => ({ name: said.name.value.trim(), shared: said.shared.checked, mode: said.mode.value as BoardMode, filter: filter.filter(), ...withSplit(split.given()) });
  shell(FilledPage(
    PageHeader({ title: board ? t('boards.editTitle', { name: board.name }) : t('boards.newTitle'), intro: t('boards.intro') }),
    SplitPanel(boardForm(board, said, given, { filter: FormSection(t('boards.sectionFilter'), filter.element), split: split.fields }), beside.element, { scrolled: true }),
  ));
  beside.show(filter.filter());
  said.name.focus();
});
