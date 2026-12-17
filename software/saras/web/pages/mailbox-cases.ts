// What becomes of the emails in the mailbox they came from (decision 0100): three settings, marked read, archived, deleted, each
// saying when it holds, as cases joined by "or"; none, and it never does. A case is a state of the conversation: the steps it stands
// in, for how many days at least, and the conditions of any rule (line-fields.ts). It is written in the dialog of a rule, named after
// its effect, and changed and taken away here. Under Archived, an administrator says whether what saras archived goes back to the
// inbox when its conversation meets no case any more.

import type { Mailbox } from '../../shared/mailbox.ts';
import { MAILBOX_EFFECTS } from '../../shared/rule.ts';
import type { MailboxEffect, SortingLine, StepNamed } from '../../shared/rule.ts';
import { STEPS, isStep } from '../../shared/workflow.ts';
import { forgetSortingLine } from '../api/rules.ts';
import { choosePuttingBack } from '../api/settings.ts';
import { t } from '../i18n.ts';
import { run } from '../operation.ts';
import { isAdmin, me, refreshMe } from '../session.ts';
import { ActionButton, confirmAction, guard } from './actions.ts';
import type { Done } from './reading.ts';
import { lineDialog } from './line-dialog.ts';
import { having, heldFor, nameOf, stepChips, who } from './line-said.ts';
import { Button } from '../ui/atoms/button.ts';
import { Toggle } from '../ui/atoms/input.ts';
import { Muted } from '../ui/atoms/text.ts';
import { ValueChip, ValueChips } from '../ui/atoms/value-chip.ts';
import type { Child } from '../ui/dom.ts';
import { CheckField } from '../ui/molecules/field.ts';
import { Table } from '../ui/molecules/table.ts';

/** What the page does once something changed: says it, and draws itself again. */
export interface Cases { lines: SortingLine[]; mailboxes: Mailbox[]; done: Done; again: () => void }

/** Where a new case stands, until its writer says: marked read, out of the step to sort; archived, where a conversation ends; deleted, in the last step. */
const STANDS_FIRST: Record<MailboxEffect, StepNamed[]> = { read: ['todo', 'sent', 'none', 'ignored'], archive: ['none', 'ignored'], delete: ['ignored'] };

/** The steps a case names: every step but one, said so, where it names all the others; else each as its chip. */
function standsIn(named: StepNamed[]): Child {
  const left = STEPS.filter(({ key }) => !named.includes(key));
  return named.every(isStep) && left.length === 1 ? t('rules.itStandsAnywhereBut', { step: nameOf(left[0].key) }) : [t('rules.itStandsIn'), stepChips(named)];
}

/** A case, as a sentence: joined to the one before by "or"; where it stands, for how long at least, and who, what words, what values. */
const said = (line: SortingLine, index: number): Child => ValueChips([
  index > 0 && Muted(t('rules.orCase')), standsIn(line.standingIn ?? []), line.afterDays !== null && t('rules.forAtLeastCount', { days: line.afterDays }), line.afterHours !== null && t('rules.forAtLeastHours', { hours: line.afterHours }),
  line.pattern !== null && [t('rules.from').toLowerCase(), who(line)], line.newsletter && ValueChip(t('rules.newsletters'), { small: true }), line.subject !== null && t('rules.quoted', { subject: line.subject }), having(line),
]);

const titleOf = (effect: MailboxEffect): string => t('rules.caseTitle', { effect });

const editButton = (line: SortingLine, { done }: Cases): Child => line.canManage && Button(t('common.edit'), { size: 'small', onClick: guard(() => lineDialog(line, line, titleOf(line.effect!), done)) });

/** ForgetSortingLine, once confirmed. */
const forgetButton = (line: SortingLine, { again }: Cases): Child => line.canManage && ActionButton(t('rules.forgetCase'), '…', async () => {
  if (!(await confirmAction(t('rules.confirmForgetCase', { effect: line.effect ?? '' }), t('rules.forgetCase')))) return;
  await run(forgetSortingLine, line.id);
  again();
}, { variant: 'danger', size: 'small', icon: 'trash', iconOnly: true });

const addButton = (effect: MailboxEffect, { done }: Cases): Child => Button(t('rules.addCase'), {
  size: 'small', icon: 'plus',
  onClick: guard(() => lineDialog({ pattern: null, gives: {}, on: 'in', effect, standingIn: STANDS_FIRST[effect], mailbox: isAdmin() ? null : undefined }, null, titleOf(effect), done)),
});

/** ChoosePuttingBack: an administrator's to say; the others read it. */
function puttingBack({ again }: Cases): Child {
  const toggle = Toggle({ checked: me().organization.putsBack, disabled: !isAdmin() });
  toggle.addEventListener('change', guard(async () => {
    await run(choosePuttingBack, toggle.checked);
    await refreshMe();
    again();
  }));
  return CheckField(t('rules.putsBack'), toggle);
}

const FOOT: Record<MailboxEffect, (cases: Cases) => Child> = { read: () => null, archive: puttingBack, delete: () => t('rules.deletedHow') };

/** The widths of the mailbox and of who wrote it, the same in each table, so that their columns line up. */
const WIDTHS = ['22%', '20%'];

/** One setting: its cases, or that it never holds. */
function block(effect: MailboxEffect, cases: Cases): Child {
  const its = cases.lines.filter((line) => line.effect === effect);
  const rows = its.map((line, index): Child[] => [said(line, index), heldFor(line, cases.mailboxes), line.by ?? Muted(t('rules.byNobody')), [editButton(line, cases), forgetButton(line, cases)]]);
  return Table({ title: t('rules.effectWhen', { effect }), tools: addButton(effect, cases), foot: FOOT[effect](cases), columns: [t('rules.theConversation'), t('rules.mailbox'), t('rules.by')], widths: WIDTHS, actions: t('common.actions') },
    rows.length ? rows : [[Muted(t('rules.never')), null, null, null]]);
}

export const mailboxCases = (cases: Cases): Child => MAILBOX_EFFECTS.map((effect) => block(effect, cases));
