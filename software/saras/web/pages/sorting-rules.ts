// The sorting lines, the rule every organisation has (decisions 0071, 0088): a table, a line per conditions (what it answers, a conversation
// that starts or a reply in the steps it names, decision 0092; who wrote, words of the subject, newsletters) with what the conversations they meet are given, the mailbox the line holds for and who wrote it. A line is written from a conversation to sort (sender-of-thread.ts),
// from any email somebody else wrote, or here, in the same dialog (line-dialog.ts); it is changed and taken away here.

import type { Mailbox } from '../../shared/mailbox.ts';
import { STATUS } from '../../shared/attribute.ts';
import type { SortingLine, StepNamed } from '../../shared/rule.ts';
import { STEPS, isStep } from '../../shared/workflow.ts';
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
import { nameOfStep, steps } from './marks.ts';
import { shell } from './shell.ts';
import { Button } from '../ui/atoms/button.ts';
import { Code, Muted } from '../ui/atoms/text.ts';
import { ValueChip, ValueChips } from '../ui/atoms/value-chip.ts';
import type { Child } from '../ui/dom.ts';
import { EmptyState } from '../ui/molecules/empty-state.ts';
import { PageHeader } from '../ui/molecules/page-header.ts';
import { Table } from '../ui/molecules/table.ts';
import { Page } from '../ui/organisms/page.ts';

/** What a line gives, each value as its chip: the step first, or that what it speaks of stays to sort, or where it is; a value of an attribute that is gone is not shown. */
const given = ({ gives, on }: SortingLine): Child => ValueChips([
  gives.status ? ValueChip(nameOfStep(gives.status), { color: steps().find((step) => step.key === gives.status)?.color }) : Muted(t(on === 'reply' ? 'rules.staysWhereItIs' : 'rules.staysToSort')),
  session.attributes.filter((attribute) => attribute.key !== STATUS && gives[attribute.key] !== undefined).map((attribute) => chipFor(attribute, gives[attribute.key])),
]);

/** The mailbox a line holds for, by its address; every mailbox, when it names none. */
const heldFor = (line: SortingLine, mailboxes: Mailbox[]): Child => (line.mailbox === null ? Muted(t('rules.everyMailbox')) : mailboxes.find((mailbox) => mailbox.id === line.mailbox)?.email ?? '');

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

/** A new line, in the dialog: it gives nothing yet, and what its sender starts stays to sort until the member says otherwise. */
const NEW_LINE = { pattern: '', gives: {} };
const newButton = (): Child => Button(t('rules.new'), { variant: 'primary', onClick: guard(() => lineDialog(NEW_LINE, null, t('rules.newTitle'), done)) });

/** Change the line, in the dialog, where the member manages it. */
const editButton = (line: SortingLine): Child => line.canManage && Button(t('common.edit'), { size: 'small', onClick: guard(() => lineDialog(line, line, t('rules.editTitle', { line: lineName(line) }), done)) });

/** Who a line speaks of, and what of the email: anyone, and any email, where it names none; newsletters only, where it says so. */
const who = (line: SortingLine): Child => (line.pattern === null ? Muted(t('rules.anyone')) : Code(line.pattern));
const subjectOf = (line: SortingLine): Child => (line.subject === null ? !line.newsletter && Muted(t('rules.anySubject')) : t('rules.quoted', { subject: line.subject }));
const words = (line: SortingLine): Child => [line.newsletter && ValueChip(t('rules.newsletters'), { small: true }), subjectOf(line)];

/** The steps a line names, in the order of the workflow, then the kinds. */
const inOrder = (named: StepNamed[]): StepNamed[] => [...STEPS.map(({ key }) => key).filter((key) => named.includes(key)), ...named.filter((name) => !isStep(name))];

/** What a line answers: a conversation that starts, or a reply in the steps it names, by their names, or every step of a kind. */
const nameOf = (named: StepNamed): string => (isStep(named) ? nameOfStep(named) : t('rules.everyStepOfKind', { kind: named }));
const answers = ({ on, standingIn }: SortingLine): Child => (on === 'start' ? Muted(t('rules.starts')) : t('rules.replyIn', { steps: inOrder(standingIn ?? []).map(nameOf).join(', ') }));

const lineRow = (mailboxes: Mailbox[]) => (line: SortingLine): Child[] => [answers(line), who(line), words(line), given(line), heldFor(line, mailboxes), line.by ?? Muted(t('rules.byNobody')), [editButton(line), forgetButton(line)]];

export const sortingRulesPage = guard(async () => {
  const [lines, mailboxes] = await Promise.all([readSortingLines(), readMailboxes()]);
  shell(Page(
    PageHeader({ title: t('rules.title'), intro: t('rules.intro') }, newButton()),
    lines.length
      ? Table({ columns: [t('rules.when'), t('rules.sender'), t('rules.subject'), t('rules.gives'), t('rules.mailbox'), t('rules.by')], actions: t('common.actions') }, lines.map(lineRow(mailboxes)))
      : EmptyState(t('rules.none'), { icon: 'play' }),
  ));
});
