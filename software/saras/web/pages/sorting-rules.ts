// The rules of an organisation, in two parts told apart by where they act and by their shape: the sorting rules, in saras, a list of
// rules on what happens to a conversation (it starts, they reply, it stays in a step: decisions 0071, 0088, 0096, 0099), with what
// the conversations they meet are given; and what becomes of the emails in the mailbox they came from, three settings that each say
// when they hold (mailbox-cases.ts, decision 0100). A sorting rule is written from a conversation to sort (sender-of-thread.ts), from
// any email somebody else wrote, or here, in the same dialog (line-dialog.ts); it is changed and taken away here.

import type { Mailbox } from '../../shared/mailbox.ts';
import { STATUS } from '../../shared/attribute.ts';
import { inTheMailbox } from '../../shared/rule.ts';
import type { SortingLine } from '../../shared/rule.ts';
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

/** A new rule, in the dialog: it gives nothing yet. */
const newButton = (): Child => Button(t('rules.new'), { variant: 'primary', icon: 'plus', onClick: guard(() => lineDialog({ pattern: '', gives: {} }, null, t('rules.newTitle'), done)) });

/** Change the rule, in the dialog, where the member manages it. */
const editButton = (line: SortingLine): Child => line.canManage && Button(t('common.edit'), { size: 'small', onClick: guard(() => lineDialog(line, line, t('rules.editTitle', { line: lineName(line) }), done)) });

/** What a rule answers, as its dialog says it: a conversation that starts; a reply in the steps it names, by their names, or every step of a kind; a stay, the steps as chips and the days. */
function answers({ on, standingIn, afterDays }: SortingLine): Child {
  if (on === 'start') return Muted(t('rules.onStart'));
  if (on === 'reply') return t('rules.replyIn', { steps: inOrder(standingIn ?? []).map(nameOf).join(', ') });
  return ValueChips([t('rules.staysIn'), stepChips(standingIn), t('rules.forDaysCount', { days: afterDays ?? 0 })]);
}

const lineRow = (mailboxes: Mailbox[]) => (line: SortingLine): Child[] => [
  [answers(line), ' ', having(line)], who(line), words(line), heldFor(line, mailboxes), given(line), line.by ?? Muted(t('rules.byNobody')), [editButton(line), forgetButton(line)],
];

/** The sorting rules: their table, or a line that says there is none yet. */
const listOf = (lines: SortingLine[], mailboxes: Mailbox[]): Child => (lines.length
  ? Table({ columns: [t('rules.when'), t('rules.from'), t('rules.subject'), t('rules.mailbox'), t('rules.given'), t('rules.by')], actions: t('common.actions') }, lines.map(lineRow(mailboxes)))
  : Card({}, Text({ muted: true }, t('rules.none'))));

export const sortingRulesPage = guard(async () => {
  const [lines, mailboxes] = await Promise.all([readSortingLines(), readMailboxes()]);
  shell(Page(
    PageHeader({ title: t('rules.title'), intro: t('rules.intro') }),
    PageSection({ title: t('rules.sortingTitle'), where: t('rules.sortingWhere'), icon: 'kanban', intro: t('rules.sortingIntro') }, newButton(),
      listOf(lines.filter((line) => !inTheMailbox(line)), mailboxes)),
    PageSection({ title: t('rules.mailboxTitle'), where: t('rules.mailboxWhere'), icon: 'mail', intro: t('rules.mailboxIntro') }, null,
      mailboxCases({ lines: lines.filter(inTheMailbox), mailboxes, done, again: () => void sortingRulesPage() })),
  ));
});
