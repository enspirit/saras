// Making a key to one board for an AI agent, and handing it over: the commands the agent runs, which hold the key, shown once.

import type { Attribute } from '../../shared/attribute.ts';
import type { NewBoardKey } from '../../shared/board-key.ts';
import type { Board } from '../../shared/board.ts';
import { createBoardKey } from '../api/board-keys.ts';
import { t, tRich } from '../i18n.ts';
import { ActionButton, SubmitForm, notify } from './actions.ts';
import { Button } from '../ui/atoms/button.ts';
import { Input, Select } from '../ui/atoms/input.ts';
import { Strong, Text } from '../ui/atoms/text.ts';
import type { Child } from '../ui/dom.ts';
import { Callout } from '../ui/molecules/callout.ts';
import { Card } from '../ui/molecules/card.ts';
import { CheckGroup } from '../ui/molecules/check-group.ts';
import { CodeList } from '../ui/molecules/code-list.ts';
import { Block, Field } from '../ui/molecules/field.ts';
import { Actions, FormRow } from '../ui/molecules/form.ts';
import { run } from '../operation.ts';

/** For how many days a key may be made, and what is offered first. */
const DAYS = [7, 30, 90, 365];
const DAYS_FIRST = 90;

/** What an agent runs to begin with: fetches the tool, says where the server is and what opens it, and asks for the board. */
const commandsFor = (secret: string): string[] => [
  `curl -fsS -o saras.mjs ${location.origin}/agent/saras.mjs`,
  `export SARAS_URL=${location.origin}`,
  `export SARAS_KEY=${secret}`,
  'node saras.mjs help',
];

/** The key just made, in the commands to hand over: it cannot be shown again. */
function handedOver({ key, secret }: NewBoardKey): HTMLDivElement {
  const commands = commandsFor(secret);
  const copy = ActionButton(t('common.copy'), '…', () => navigator.clipboard.writeText(commands.join('\n')).then(() => notify(t('agents.copied')), () => notify(t('agents.copyFailed'), true)), { icon: 'copy' });
  return Callout('ok', tRich('agents.ready', { name: key.name }, { strong: Strong }), CodeList(commands, { lines: true }), Actions(copy));
}

/** The form of a new key. `onMade` gets it, with what opens. */
function keyForm(boards: Board[], attributes: Attribute[], onMade: (made: NewBoardKey) => void): HTMLFormElement {
  const name = Input({ required: true, maxlength: 80, placeholder: t('agents.namePlaceholder') });
  const board = Select(boards.map(({ id, name: label }) => ({ value: id, label })), { required: true });
  const days = Select(DAYS.map((count) => ({ value: count, label: t('agents.daysOf', { count }), selected: count === DAYS_FIRST })));
  const settable = CheckGroup({ legend: t('agents.maySet'), name: 'settable', hint: t('agents.maySetWarning'), options: attributes.map(({ key, name: label }) => ({ value: key, label })) });
  const create = Button(t('agents.create'), { variant: 'primary', type: 'submit' });
  return SubmitForm(create, '…', async () => onMade(await run(createBoardKey, { name: name.value.trim(), board: Number(board.value), days: Number(days.value), attributes: settable.values() })),
    Block(Callout('warn', t('agents.warning'))),
    Field(t('agents.name'), name),
    FormRow(Field(t('agents.board'), board), Field(t('agents.days'), days, { size: 'narrow' })),
    attributes.length > 0 && settable.element,
    Actions(create));
}

/** CreateBoardKey: the form, then in its place what was made. */
export function newKey(boards: Board[], attributes: Attribute[], badges: Child[]): Child {
  const card = Card({ title: t('agents.newTitle'), badges, form: true });
  const settable = attributes.filter(({ system }) => !system);
  card.append(boards.length ? keyForm(boards, settable, (made) => card.replaceWith(handedOver(made))) : Text({ muted: true }, t('agents.noBoard')));
  return card;
}
