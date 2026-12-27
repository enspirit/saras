// Settings → AI agents: whether the members of the organisation may give an AI agent a key to one of their boards (administrators),
// and the keys one made (decision 0160).

import type { BoardKey, BoardKeyState } from '../../shared/board-key.ts';
import type { Board } from '../../shared/board.ts';
import type { Profile } from '../../shared/member.ts';
import { readAttributes } from '../api/attributes.ts';
import { confirmBoardKey, readBoardKeys, revokeBoardKey } from '../api/board-keys.ts';
import { readBoards } from '../api/boards.ts';
import { allowBoardKeys } from '../api/settings.ts';
import { t } from '../i18n.ts';
import { fmtDay } from '../i18n/dates.ts';
import { showPage } from '../navigation.ts';
import { ActionButton, confirmAction, messageOf, notify } from './actions.ts';
import { newKey } from './new-board-key.ts';
import { isAdmin } from '../session.ts';
import { Badge } from '../ui/atoms/badge.ts';
import { Toggle } from '../ui/atoms/input.ts';
import { Muted, Strong } from '../ui/atoms/text.ts';
import type { Child } from '../ui/dom.ts';
import { Callout } from '../ui/molecules/callout.ts';
import { Card } from '../ui/molecules/card.ts';
import { CheckField } from '../ui/molecules/field.ts';
import { HelpButton } from '../ui/molecules/help-button.ts';
import { Table } from '../ui/molecules/table.ts';
import { run } from '../operation.ts';

const help = (): HTMLButtonElement => HelpButton({ title: t('agents.helpTitle'), text: t('agents.help'), closeLabel: t('common.close') });

/** AllowBoardKeys, at once: the page is drawn again, with one's keys or without. */
function allowing(allowed: boolean): Child {
  const toggle = Toggle({ checked: allowed });
  toggle.addEventListener('change', async () => {
    try {
      await run(allowBoardKeys, toggle.checked);
      notify(t(toggle.checked ? 'agents.allowed' : 'agents.forbidden'));
      showPage();
    } catch (e) {
      toggle.checked = !toggle.checked;
      notify(messageOf(e), true);
    }
  });
  return CheckField(t('agents.allow'), toggle);
}

const STATES: Record<BoardKeyState, { label: string; tone: 'ok' | 'neutral' | 'warn' }> = {
  open: { label: 'agents.open', tone: 'ok' }, expired: { label: 'agents.expired', tone: 'neutral' }, paused: { label: 'agents.paused', tone: 'warn' },
};

const confirmButton = ({ id }: BoardKey): HTMLButtonElement => ActionButton(t('agents.confirm'), '…', async () => {
  await run(confirmBoardKey, id);
  notify(t('agents.confirmed'));
  showPage();
}, { size: 'small' });

const revokeButton = ({ id, name }: BoardKey): HTMLButtonElement => ActionButton(t('agents.revoke'), '…', async () => {
  if (!(await confirmAction(t('agents.confirmRevoke', { name }), t('agents.revoke')))) return;
  await run(revokeBoardKey, id);
  notify(t('agents.revoked'));
  showPage();
}, { variant: 'ghost', size: 'small' });

const keyRow = (key: BoardKey, boards: Board[]): Child[] => [
  Strong(key.name),
  boards.find(({ id }) => id === key.board)?.name ?? '',
  Badge(t(STATES[key.state].label), STATES[key.state].tone),
  fmtDay(key.expiresAt),
  key.usedAt ? fmtDay(key.usedAt) : Muted(t('agents.never')),
  [key.state === 'paused' && confirmButton(key), revokeButton(key)],
];

const keysTable = (keys: BoardKey[], boards: Board[]): Child =>
  Table({ title: t('agents.keysTitle'), columns: [t('agents.name'), t('agents.board'), t('agents.state'), t('agents.expires'), t('agents.used')], actions: t('common.actions'), stacked: 'titled' }, keys.map((key) => keyRow(key, boards)));

/** Whether agents are allowed, for administrators to choose; then, where they are, one's keys and a new one. A key made before they were forbidden can still be revoked. */
export async function agents({ organization }: Profile): Promise<Child> {
  const [keys, boards, attributes] = await Promise.all([readBoardKeys(), readBoards(), readAttributes()]);
  const allowed = organization.boardKeys;
  return [
    isAdmin() && Card({ title: t('agents.allowedTitle', { organization: organization.name }), badges: [help()], form: true }, allowing(allowed)),
    !allowed && !isAdmin() && Callout('info', t('agents.notAllowed', { organization: organization.name })),
    keys.length > 0 && keysTable(keys, boards),
    allowed && newKey(boards, attributes, isAdmin() ? [] : [help()]),
  ];
}
