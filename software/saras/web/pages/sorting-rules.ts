// The rules of an organisation, in parts told apart by where they act and by their shape: the rules in saras, lists of rules on what
// happens to a conversation (it starts, they reply, it stays in a step: decisions 0071, 0088, 0096, 0099), with what the
// conversations they meet are given, in two lists: the sender rules, which name who wrote, and the sorting rules, which name nobody
// and move conversations from one step to another (decision 0102); and what becomes of the emails in the mailbox they came from, three settings that each say
// when they hold (mailbox-cases.ts, decision 0100). Each part is a tab of its own: #/rules, #/rules/sorting, #/rules/mailbox. A sorting rule is written from a conversation to sort (sender-of-thread.ts), from
// any email somebody else wrote, or here, in the same dialog (line-dialog.ts); it is changed and taken away here.

import type { Mailbox } from '../../shared/mailbox.ts';
import { STATUS } from '../../shared/attribute.ts';
import { familyOf, inTheMailbox } from '../../shared/rule.ts';
import type { RuleFamily, SortingLine } from '../../shared/rule.ts';
import { readMailboxes } from '../api/mailboxes.ts';
import { forgetSortingLine, readSortingLines } from '../api/rules.ts';
import { t } from '../i18n.ts';
import { run } from '../operation.ts';
import { session } from '../session.ts';
import { chipFor } from './attribute-values.ts';
import { ActionButton, confirmAction, guard, messageOf, toast } from './actions.ts';
import type { Done } from './reading.ts';
import { lineDialog } from './line-dialog.ts';
import { lineName } from './line-fields.ts';
import { having, heldFor, inOrder, nameOf, stepChips, who, words } from './line-said.ts';
import { mailboxCases } from './mailbox-cases.ts';
import { nameOfStep, steps } from './marks.ts';
import { shell } from './shell.ts';
import { Button } from '../ui/atoms/button.ts';
import { Muted, Text } from '../ui/atoms/text.ts';
import { ValueChip, ValueChips } from '../ui/atoms/value-chip.ts';
import type { Child } from '../ui/dom.ts';
import { Card } from '../ui/molecules/card.ts';
import { PageHeader, PageSection } from '../ui/molecules/page-header.ts';
import { Table } from '../ui/molecules/table.ts';
import { Tabs } from '../ui/molecules/tabs.ts';
import { Page } from '../ui/organisms/page.ts';

/** What a line gives, each value as its chip: the step first, or that what it speaks of stays to sort, or where it is; a value of an attribute that is gone is not shown. */
const given = ({ gives, on }: SortingLine): Child => ValueChips([
  gives.status ? ValueChip(nameOfStep(gives.status), { color: steps().find((step) => step.key === gives.status)?.color }) : Muted(t(on === 'start' ? 'rules.staysToSort' : 'rules.staysWhereItIs')),
  session.attributes.filter((attribute) => attribute.key !== STATUS && gives[attribute.key] !== undefined).map((attribute) => chipFor(attribute, gives[attribute.key])),
]);

/** ForgetSortingLine, once confirmed. */
const forgetButton = (line: SortingLine): Child => line.canManage && ActionButton(t('rules.forget'), '…', async () => {
  if (!(await confirmAction(t('rules.confirmForget', { line: lineName(line) }), t('rules.forget')))) return;
  await run(forgetSortingLine, line.id);
  void sortingRulesPage();
}, { variant: 'danger', size: 'small', icon: 'trash', iconOnly: true });

/** What follows a line saved: it says what it did, with Undo where there is one, and the page is drawn again, as after Undo. */
const done: Done = (message, undo) => {
  const takeBack = (): void => void undo?.().then(() => sortingRulesPage(), (e) => toast(messageOf(e), true));
  toast(message, false, undo && { label: t('common.undo'), onClick: takeBack });
  void sortingRulesPage();
};

/** What a new rule of each family starts from, giving nothing yet: a sender rule, who wrote, to say; a sorting rule, a conversation that stays in a step. */
const STARTS: Record<RuleFamily, { pattern: string | null; on?: 'stay' }> = { sender: { pattern: '' }, sorting: { pattern: null, on: 'stay' } };

/** A new rule of a family, in the dialog. */
const newButton = (family: RuleFamily): Child => Button(t('rules.new', { family }), {
  variant: 'primary', icon: 'plus', onClick: guard(() => lineDialog({ ...STARTS[family], gives: {} }, null, t('rules.new', { family }), done)),
});

/** Change the rule, in the dialog, where the member manages it. */
const editButton = (line: SortingLine): Child => line.canManage && Button(t('common.edit'), { size: 'small', onClick: guard(() => lineDialog(line, line, t('rules.editTitle', { family: familyOf(line), line: lineName(line) }), done)) });

/** What a rule answers, as its dialog says it: any email; a conversation that starts; a reply in the steps it names, by their names, or every step of a kind; a stay, the steps as chips and the days. */
function answers({ on, standingIn, afterDays }: SortingLine): Child {
  if (on === 'start') return Muted(t('rules.onStart'));
  if (on === 'email') return t('rules.onEmail');
  if (on === 'reply') return t('rules.replyIn', { steps: inOrder(standingIn ?? []).map(nameOf).join(', ') });
  return ValueChips([t('rules.staysIn'), stepChips(standingIn), t('rules.forDaysCount', { days: afterDays ?? 0 })]);
}

/** A row: who wrote first, for a sender rule, which is named after them; a sorting rule names nobody. */
const lineRow = (mailboxes: Mailbox[], family: RuleFamily) => (line: SortingLine): Child[] => [
  ...(family === 'sender' ? [who(line)] : []), [answers(line), ' ', having(line)], words(line), heldFor(line, mailboxes), given(line), line.by ?? Muted(t('rules.byNobody')), [editButton(line), forgetButton(line)],
];

const columnsOf = (family: RuleFamily): string[] => [...(family === 'sender' ? [t('rules.from')] : []), t('rules.when'), t('rules.subject'), t('rules.mailbox'), t('rules.given'), t('rules.by')];

/** The rules of a family: their table, or a line that says there is none yet. */
const listOf = (lines: SortingLine[], mailboxes: Mailbox[], family: RuleFamily): Child => (lines.length
  ? Table({ columns: columnsOf(family), actions: t('common.actions') }, lines.map(lineRow(mailboxes, family)))
  : Card({}, Text({ muted: true }, t('rules.none', { family }))));

/** A part of the page: the rules of a family, with the button that writes one more. */
const familySection = (family: RuleFamily, lines: SortingLine[], mailboxes: Mailbox[]): Child => PageSection(
  { title: t('rules.familyTitle', { family }), where: t('rules.sortingWhere'), icon: family === 'sender' ? 'users' : 'kanban', intro: t('rules.familyIntro', { family }) },
  newButton(family), listOf(lines.filter((line) => !inTheMailbox(line) && familyOf(line) === family), mailboxes, family),
);

/** The three parts of the page, a tab each, by the last part of its address: the sender rules first. */
type RulesTab = RuleFamily | 'mailbox';
const tabOf = (part: string): RulesTab => (part === 'sorting' || part === 'mailbox' ? part : 'sender');
const rulesTabs = (tab: RulesTab): HTMLElement => Tabs([
  { label: t('rules.familyTitle', { family: 'sender' }), href: '#/rules', current: tab === 'sender' },
  { label: t('rules.familyTitle', { family: 'sorting' }), href: '#/rules/sorting', current: tab === 'sorting' },
  { label: t('rules.mailboxTitle'), href: '#/rules/mailbox', current: tab === 'mailbox' },
]);

/** The tab shown, which the page is drawn again on after a change. */
let shown: RulesTab = 'sender';

const mailboxSection = (lines: SortingLine[], mailboxes: Mailbox[]): Child =>
  PageSection({ title: t('rules.mailboxTitle'), where: t('rules.mailboxWhere'), icon: 'mail', intro: t('rules.mailboxIntro') }, null,
    mailboxCases({ lines: lines.filter(inTheMailbox), mailboxes, done, again: () => void sortingRulesPage() }));

export const sortingRulesPage = guard(async (part?: string) => {
  if (part !== undefined) shown = tabOf(part);
  const [lines, mailboxes] = await Promise.all([readSortingLines(), readMailboxes()]);
  const content = shown === 'mailbox' ? mailboxSection(lines, mailboxes) : familySection(shown, lines, mailboxes);
  shell(Page(PageHeader({ title: t('rules.title'), intro: t('rules.intro') }), rulesTabs(shown), content));
});
