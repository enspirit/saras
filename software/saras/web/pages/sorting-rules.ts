// The rules of an organisation, in two lists of the same lines, told apart by where they act (decision 0098): the sorting rules, in
// saras, and the mailbox rules, in the mailbox a conversation came from, each list under its title with its own button, the same
// table and the same dialog. The sorting lines, the rule every organisation has (decisions 0071, 0088): a table, a line per conditions (what it answers, a conversation
// that starts or a reply in the steps it names, decision 0096; who wrote, words of the subject, newsletters) with what the conversations they meet are given, the mailbox the line holds for and who wrote it. A line is written from a conversation to sort (sender-of-thread.ts),
// from any email somebody else wrote, or here, in the same dialog (line-dialog.ts); it is changed and taken away here.

import type { Mailbox } from '../../shared/mailbox.ts';
import { STATUS } from '../../shared/attribute.ts';
import { inTheMailbox } from '../../shared/rule.ts';
import type { SortingLine, StepNamed } from '../../shared/rule.ts';
import { STEPS, STEP_KINDS, isStep } from '../../shared/workflow.ts';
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
import { Code, Muted, Text } from '../ui/atoms/text.ts';
import { ValueChip, ValueChips, ValuePassage } from '../ui/atoms/value-chip.ts';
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

/** The mailbox a line holds for, by its address; every mailbox, when it names none. */
const heldFor = (line: SortingLine, mailboxes: Mailbox[]): Child => (line.mailbox === null ? Muted(t('rules.everyMailbox')) : mailboxes.find((mailbox) => mailbox.id === line.mailbox)?.email ?? '');

/** ForgetSortingLine, once confirmed. */
const forgetButton = (line: SortingLine): Child => line.canManage && ActionButton(t('rules.forget'), '…', async () => {
  if (!(await confirmAction(inTheMailbox(line) ? t('rules.confirmForgetMailbox') : t('rules.confirmForget', { line: lineName(line) }), t('rules.forget')))) return;
  await run(forgetSortingLine, line.id);
  void sortingRulesPage();
}, { variant: 'danger', size: 'small', icon: 'trash', iconOnly: true });

/** What follows a line saved: it says what it did, with Undo where there is one, and the page is drawn again, as after Undo. */
const done: Done = (message, undo) => {
  const takeBack = (): void => void undo?.().then(() => sortingRulesPage(), (e) => toast(messageOf(e), true));
  toast(message, false, undo && { label: t('common.undo'), onClick: takeBack });
  void sortingRulesPage();
};

/** A new line, in the dialog: a sorting rule gives nothing yet; a mailbox rule speaks of every move, and asks nothing yet. */
const NEW_LINE = { pattern: null, gives: {} };
const newButton = (): Child => Button(t('rules.new'), { variant: 'primary', icon: 'plus', onClick: guard(() => lineDialog({ ...NEW_LINE, pattern: '' }, null, t('rules.newTitle'), done)) });
const newMailboxButton = (): Child => Button(t('rules.newMailbox'), { variant: 'primary', icon: 'plus', onClick: guard(() => lineDialog({ ...NEW_LINE, on: 'move', asks: [] }, null, t('rules.newMailboxTitle'), done)) });

/** Change the line, in the dialog, where the member manages it. */
const editButton = (line: SortingLine): Child => line.canManage && Button(t('common.edit'), { size: 'small', onClick: guard(() => lineDialog(line, line, inTheMailbox(line) ? t('rules.editMailboxTitle') : t('rules.editTitle', { line: lineName(line) }), done)) });

/** Who a line speaks of, and what of the email: anyone, and any email, where it names none; newsletters only, where it says so. */
const who = (line: SortingLine): Child => (line.pattern === null ? Muted(t('rules.anyone')) : Code(line.pattern));
const subjectOf = (line: SortingLine): Child => (line.subject === null ? !line.newsletter && Muted(t('rules.anySubject')) : t('rules.quoted', { subject: line.subject }));
const words = (line: SortingLine): Child => [line.newsletter && ValueChip(t('rules.newsletters'), { small: true }), subjectOf(line)];

/** The steps a line names, in the order of the workflow, then the kinds. */
const inOrder = (named: StepNamed[]): StepNamed[] => [...STEPS.map(({ key }) => key), ...STEP_KINDS].filter((name) => named.includes(name));

const nameOf = (named: StepNamed): string => (isStep(named) ? nameOfStep(named) : t('rules.everyStepOfKind', { kind: named }));
const stepChip = (named: StepNamed): Child => ValueChip(nameOf(named), isStep(named) ? { color: steps().find((step) => step.key === named)?.color, small: true } : { plain: true, small: true });
const stepsOf = (named: StepNamed[] | null): Child => (named ? inOrder(named).map(stepChip) : Muted(t('rules.anyStep')));

/**
 * What a line answers, as its dialog says it: a conversation that starts; a reply in the steps it names, by their names, or every step
 * of a kind; a move, the steps it leaves, an arrow, those it reaches, each as its chip, any step where it names none; a stay, the
 * steps as chips and the days.
 */
function answers({ on, standingIn, reaching, afterDays }: SortingLine): Child {
  if (on === 'start') return Muted(t('rules.onStart'));
  if (on === 'reply') return t('rules.replyIn', { steps: inOrder(standingIn ?? []).map(nameOf).join(', ') });
  return on === 'move' ? ValuePassage(stepsOf(standingIn), stepsOf(reaching)) : ValueChips([t('rules.staysIn'), stepsOf(standingIn), t('rules.forDaysCount', { days: afterDays ?? 0 })]);
}

/** The values a line on a move or on a stay asks its conversation to have, each as its chip; nothing, where it asks none. */
const having = (line: SortingLine): Child => ValueChips(session.attributes.flatMap((attribute) => (line.having?.[attribute.key] ?? []).map((value) => chipFor(attribute, value))));

/** What a mailbox rule asks of the mailbox, each as its chip. */
const asked = ({ asks }: SortingLine): Child => ValueChips((asks ?? []).map((ask) => ValueChip(t('rules.ask', { ask }), { plain: true })));

const lineRow = (mailboxes: Mailbox[]) => (line: SortingLine): Child[] => [
  [answers(line), ' ', having(line)], who(line), words(line), heldFor(line, mailboxes), inTheMailbox(line) ? asked(line) : given(line), line.by ?? Muted(t('rules.byNobody')), [editButton(line), forgetButton(line)],
];

/** One list of rules: its table, or a line that says it holds none yet. What its lines do is named by its last column but one. */
const listOf = (lines: SortingLine[], mailboxes: Mailbox[], does: string, none: string): Child => (lines.length
  ? Table({ columns: [t('rules.when'), t('rules.from'), t('rules.subject'), t('rules.mailbox'), does, t('rules.by')], actions: t('common.actions') }, lines.map(lineRow(mailboxes)))
  : Card({}, Text({ muted: true }, none)));

export const sortingRulesPage = guard(async () => {
  const [lines, mailboxes] = await Promise.all([readSortingLines(), readMailboxes()]);
  shell(Page(
    PageHeader({ title: t('rules.title'), intro: t('rules.intro') }),
    PageSection({ title: t('rules.sortingTitle'), where: t('rules.sortingWhere'), icon: 'kanban', intro: t('rules.sortingIntro') }, newButton(),
      listOf(lines.filter((line) => !inTheMailbox(line)), mailboxes, t('rules.given'), t('rules.none'))),
    PageSection({ title: t('rules.mailboxTitle'), where: t('rules.mailboxWhere'), icon: 'mail', intro: t('rules.mailboxIntro') }, newMailboxButton(),
      listOf(lines.filter(inTheMailbox), mailboxes, t('rules.itsEmails'), t('rules.noneMailbox'))),
  ));
});
