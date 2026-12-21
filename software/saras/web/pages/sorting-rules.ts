// The rules of an organisation, a tab for each moment of a conversation they answer (decision 0126), each one table of the same
// shape (rule-table.ts): when it starts, the rules that give a new conversation its step and values (decisions 0071, 0088); when
// somebody writes in it again, those that move it from the steps they name; when it rests, those that move it after some days
// (decision 0099) and the cases of what becomes of its emails in their mailbox (mailbox-cases.ts, decision 0100). Each tab has its
// own address: #/rules, #/rules/writes, #/rules/rests. A rule is written from an email somebody else wrote, from the notice that
// offers Always (sender-of-thread.ts), or here, in the same dialog (line-dialog.ts); it is changed and taken away here.

import type { LineEvent, RuleMoment, SortingLine } from '../../shared/rule.ts';
import { RULE_MOMENTS } from '../../shared/rule.ts';
import { readMailboxes } from '../api/mailboxes.ts';
import { readSortingLines } from '../api/rules.ts';
import { t } from '../i18n.ts';
import { guard, messageOf, notify, undoing } from './actions.ts';
import type { Done } from './reading.ts';
import { lineDialog } from './line-dialog.ts';
import type { LineStart } from './line-fields.ts';
import { newCase, puttingBack } from './mailbox-cases.ts';
import { ruleTable } from './rule-table.ts';
import type { Listed } from './rule-table.ts';
import { shell } from './shell.ts';
import { Button } from '../ui/atoms/button.ts';
import type { Child } from '../ui/dom.ts';
import { Menu, MenuAnchor, MenuItem, opening as popping } from '../ui/molecules/menu.ts';
import type { MenuChoice } from '../ui/molecules/menu.ts';
import { PageHeader } from '../ui/molecules/page-header.ts';
import { Tabs } from '../ui/molecules/tabs.ts';
import { Page } from '../ui/organisms/page.ts';

/** What follows a line saved: it says what it did, with Undo where there is one, and the page is drawn again, as after Undo. */
const done: Done = (message, undo) => {
  const takeBack = (): void => void undo?.().then(() => sortingRulesPage(), (e) => notify(messageOf(e), true));
  notify(message, false, undo && undoing(takeBack));
  void sortingRulesPage();
};

/** What a new rule starts from, giving nothing yet: who wrote, to say; Solved and In our camp, for someone writing; Solved, for a week, for a rest. */
const STARTS: Record<RuleMoment, LineStart> = {
  starts: { pattern: '', gives: {} },
  writes: { pattern: null, on: 'write', standingIn: ['active', 'done'], gives: { status: 'sort' } },
  rests: { pattern: null, on: 'stay', standingIn: ['none'], afterDays: 7, gives: {} },
};

const opening = (start: LineStart) => guard(() => lineDialog(start, null, t('rules.new'), done));

/** A button that opens its choices, flush with its end: a choice made closes them. */
const menuOf = (button: HTMLButtonElement, choices: MenuChoice[]): Child =>
  popping(MenuAnchor(button), button, (close) => Menu(choices.map((choice) => MenuItem({ ...choice, onPick: () => (close(), choice.onPick()) }))), 'end');

/** A new rule, in the dialog; of a rest, a move in saras or a case of the mailbox, chosen from a menu under the same button. */
function newButton(moment: RuleMoment): Child {
  const button = Button(t('rules.new'), { variant: 'primary', icon: 'plus', onClick: moment === 'rests' ? undefined : opening(STARTS[moment]) });
  if (moment !== 'rests') return button;
  const choices = [{ label: t('rules.moveIt'), icon: 'kanban' as const, onPick: opening(STARTS.rests) },
    ...(['archive', 'delete'] as const).map((effect) => ({ label: t('rules.inTheMailbox', { effect }), icon: 'mail' as const, onPick: opening(newCase(effect)) }))];
  return menuOf(button, choices);
}

/** The events each tab lists the rules of. */
const EVENTS: Record<RuleMoment, LineEvent[]> = { starts: ['start'], writes: ['write'], rests: ['stay', 'in'] };

/** The tabs, by the last part of the address: the rules on a conversation that starts first. Older addresses lead where their rules are now. */
const tabOf = (part: string): RuleMoment => (part === 'writes' ? 'writes' : ['rests', 'sorting', 'mailbox'].includes(part) ? 'rests' : 'starts');
const HREF: Record<RuleMoment, string> = { starts: '#/rules', writes: '#/rules/writes', rests: '#/rules/rests' };
const rulesTabs = (tab: RuleMoment): HTMLElement => Tabs(RULE_MOMENTS.map((moment) => ({ label: t('rules.momentTitle', { moment }), href: HREF[moment], current: tab === moment })), { picker: t('rules.title') });

/** The tab shown, which the page is drawn again on after a change. */
let shown: RuleMoment = 'starts';

/** The rules of a tab; of a rest, whether what saras archived goes back, under them, where a case archives. */
function content(lines: SortingLine[], listed: Listed): Child {
  const its = lines.filter((line) => EVENTS[shown].includes(line.on));
  return ruleTable(its, listed, shown === 'rests' && its.some((line) => line.effect === 'archive') ? puttingBack(listed.again) : null);
}

export const sortingRulesPage = guard(async (part?: string) => {
  if (part !== undefined) shown = tabOf(part);
  const [lines, mailboxes] = await Promise.all([readSortingLines(), readMailboxes()]);
  const listed = { mailboxes, done, again: () => void sortingRulesPage() };
  shell(Page(PageHeader({ title: t('rules.title') }, newButton(shown)), rulesTabs(shown), content(lines, listed)));
});
