// What the form of a board says of its sub-boards (decision 0117): whether it splits, off until the member says so; by which
// attribute, where a thread stands first, or by mailbox (decision 0151); and how its sub-boards are shown. Split by where a thread
// stands, a sub-board is a list: a kanban of one step would be one column.

import { STATUS } from '../../shared/attribute.ts';
import type { Attribute } from '../../shared/attribute.ts';
import { BOARD_MODES, BY_MAILBOX } from '../../shared/board.ts';
import type { Board, BoardMode, BoardSplit } from '../../shared/board.ts';
import { t } from '../i18n.ts';
import { Select, Toggle } from '../ui/atoms/input.ts';
import { CheckField, Field } from '../ui/molecules/field.ts';
import { attributeName } from './attribute-names.ts';

const MODE_LABEL: Record<BoardMode, string> = { list: 'boards.modeList', kanban: 'boards.modeKanban' };

/** What a board splits by, by key and name: where a thread stands first, then the mailbox, then the attributes whose values the organisation lists. */
function splitting(attributes: Attribute[]): { key: string; name: string }[] {
  const listed = attributes.filter(({ kind }) => kind === 'choice').map((one) => ({ key: one.key, name: attributeName(one) }));
  const status = listed.filter(({ key }) => key === STATUS);
  return [...status, { key: BY_MAILBOX, name: t('boards.splitByMailbox') }, ...listed.filter(({ key }) => key !== STATUS)];
}

/** The fields, and the split they say: none while the switch is off. */
export function splitFields(board: Board | null, attributes: Attribute[]): { fields: HTMLElement[]; given: () => BoardSplit | undefined } {
  const split = board?.split;
  const on = Toggle({ checked: Boolean(split) });
  const by = Select(splitting(attributes).map((one) => ({ value: one.key, label: one.name, selected: one.key === split?.attribute })));
  const mode = Select(BOARD_MODES.map((one) => ({ value: one, label: t(MODE_LABEL[one]), selected: (split?.mode ?? 'list') === one })));
  const byField = Field(t('boards.splitBy'), by);
  const modeField = Field(t('boards.splitMode'), mode, { hint: t('boards.splitModeHint') });
  const kanban = mode.querySelector<HTMLOptionElement>('option[value="kanban"]')!;
  const shown = (): void => {
    [byField.hidden, modeField.hidden] = [!on.checked, !on.checked];
    kanban.disabled = by.value === STATUS;
    if (kanban.disabled) mode.value = 'list';
  };
  on.addEventListener('change', shown);
  by.addEventListener('change', shown);
  shown();
  const fields = [CheckField(t('boards.split'), on, { hint: t('boards.splitHint') }), byField, modeField];
  return { fields, given: () => (on.checked ? { attribute: by.value, mode: mode.value as BoardMode } : undefined) };
}
