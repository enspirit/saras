// The rules of one moment of a conversation, as one table, the same in every tab of the page of the rules (decision 0126): when it
// answers (the steps, the days), only if (who wrote, the subject, newsletters, the mailbox, the values), then (a step and values in
// saras, or what becomes of the emails in the mailbox), and who wrote it. A case of the mailbox (decision 0100) is a row as any rule.

import type { Mailbox } from '../../shared/mailbox.ts';
import { STATUS } from '../../shared/attribute.ts';
import type { SortingLine, StepNamed } from '../../shared/rule.ts';
import { FIRST_STEP, STEPS, isStep } from '../../shared/workflow.ts';
import { forgetSortingLine } from '../api/rules.ts';
import { t } from '../i18n.ts';
import { run } from '../operation.ts';
import { session } from '../session.ts';
import { chipFor } from './attribute-values.ts';
import { ActionButton, confirmAction, guard } from './actions.ts';
import type { Done } from './reading.ts';
import { lineDialog } from './line-dialog.ts';
import { lineName } from './line-fields.ts';
import { forwards, having, heldFor, nameOf, stepChips, who } from './line-said.ts';
import { nameOfStep, steps } from './marks.ts';
import { Button } from '../ui/atoms/button.ts';
import { Muted, Text } from '../ui/atoms/text.ts';
import { ValueChip, ValueChips } from '../ui/atoms/value-chip.ts';
import type { Child } from '../ui/dom.ts';
import { Card } from '../ui/molecules/card.ts';
import { Table } from '../ui/molecules/table.ts';

/** What the table needs of the page: the mailboxes a rule may name, and what follows a change. */
export interface Listed { mailboxes: Mailbox[]; done: Done; again: () => void }

/** The steps a rule names: every step but one, said so, where it names all the others; else each as its chip. */
function standsIn(named: StepNamed[]): Child {
  const left = STEPS.filter(({ key }) => !named.includes(key));
  return named.every(isStep) && left.length === 1 ? t('rules.itStandsAnywhereBut', { step: nameOf(left[0].key) }) : [t('rules.standsIn'), stepChips(named)];
}

/** When it answers: where the conversation stands, and for how long, of a rule on a rest or a case. */
export const when = (line: SortingLine): Child => ValueChips([
  standsIn(line.standingIn ?? []),
  line.afterDays !== null && t(line.on === 'in' ? 'rules.forAtLeastCount' : 'rules.forDaysCount', { days: line.afterDays }),
  line.afterHours !== null && t('rules.forAtLeastHours', { hours: line.afterHours }),
]);

/** Only if: what it asks of who wrote, the subject and the values; every conversation, where it asks nothing. The mailbox has its own column. */
export function onlyIf(line: SortingLine): Child {
  const asked = [line.pattern !== null && who(line), line.newsletter && ValueChip(t('rules.newsletters'), { small: true }), line.machine && ValueChip(t('rules.machine'), { small: true }), line.person && ValueChip(t('rules.person'), { small: true }), line.files && ValueChip(t('rules.files'), { small: true }), line.subject !== null && line.subject,
    having(line)].filter((said) => said !== false);
  return line.pattern === null && !line.newsletter && !line.machine && !line.person && !line.files && line.subject === null && !line.having ? Muted(t('rules.everyConversation')) : ValueChips(asked);
}

/** Then: what becomes of the emails, of a case; else the step it gives, or that it stays where it is (said but of a rule on a conversation that starts, where it stays to sort), the values it gives, and where it forwards. */
export const then = (line: SortingLine): Child => (line.effect ? ValueChip(t('rules.inTheMailbox', { effect: line.effect }), { plain: true }) : ValueChips([
  line.gives.status ? stepChip(line.gives.status) : line.on !== 'start' && Muted(t('rules.staysWhereItIs')), valuesGiven(line.gives), forwards(line),
]));

/** Then, in a table of a step: the values a line gives but its step, and where it forwards; nothing, of a line that does neither. */
const alsoDone = (line: SortingLine): Child => (valuesGiven(line.gives).length > 0 || line.forwardTo) && ValueChips([valuesGiven(line.gives), forwards(line)]);

const stepChip = (status: string): Child => ValueChip(nameOfStep(status), { color: steps().find((step) => step.key === status)?.color });
/** The values a line gives but its step. */
const valuesGiven = (gives: SortingLine['gives']): Child[] =>
  session.attributes.filter((attribute) => attribute.key !== STATUS && gives[attribute.key] !== undefined).map((attribute) => chipFor(attribute, gives[attribute.key]));

export const titleOf = (line: SortingLine): string =>
  line.effect ? t('rules.caseTitle', { effect: line.effect }) : lineName(line) ? t('rules.editTitle', { line: lineName(line) }) : t('rules.editRule');

const editButton = (line: SortingLine, { done }: Listed): Child => line.canManage && Button(t('common.edit'), { size: 'small', onClick: guard(() => lineDialog(line, line, titleOf(line), done)) });

/** ForgetSortingLine, once confirmed. */
const forgetButton = (line: SortingLine, { again }: Listed): Child => line.canManage && ActionButton(t('rules.forget'), '…', async () => {
  const asked = line.effect ? t('rules.confirmForgetCase', { effect: line.effect }) : t('rules.confirmForget', { line: lineName(line) || t('rules.everyConversation') });
  if (!(await confirmAction(asked, t('rules.forget')))) return;
  await run(forgetSortingLine, line.id);
  again();
}, { variant: 'danger', size: 'small', icon: 'trash', iconOnly: true });

/** The widths of Only if, Mailbox, Then and Written by, the same in every tab: When, or Only if where there is no When, takes what is left. */
const WIDTHS = { onlyIf: '18%', mailbox: '16%', then: '18%', by: '12%' };

/** The columns after When: the mailbox where the organisation has several, or a rule names one. */
function columnsOf(lines: SortingLine[], { mailboxes }: Listed): { key: keyof typeof WIDTHS; title: string; cell: (line: SortingLine) => Child }[] {
  const all = [{ key: 'onlyIf' as const, title: t('rules.onlyIf'), cell: onlyIf }, { key: 'mailbox' as const, title: t('rules.mailbox'), cell: (line: SortingLine) => heldFor(line, mailboxes) },
    { key: 'then' as const, title: t('rules.then'), cell: then }, { key: 'by' as const, title: t('rules.by'), cell: (line: SortingLine) => line.by ?? Muted(t('rules.byNobody')) }];
  const several = mailboxes.length > 1 || lines.some((line) => line.mailbox !== null);
  return all.filter(({ key }) => key !== 'mailbox' || several);
}

/**
 * The rules on a conversation that starts, a table for each step they give it, in the order of the workflow, those that give it none
 * with To sort, where it stays; in each, by the domain of who wrote. Then says the values they give but the step, where any gives one, and the step is the title.
 */
function byStep(lines: SortingLine[], listed: Listed): Child {
  const after = columnsOf(lines, listed).filter(({ key }) => key !== 'then' || lines.some((line) => valuesGiven(line.gives).length || line.forwardTo));
  const widths = after.slice(1).map(({ key }) => WIDTHS[key]);
  const order = STEPS.map(({ key }) => key as string);
  const sorted = [...lines].sort((a, b) => (a.pattern ?? '').replace(/^.*@/, '').localeCompare((b.pattern ?? '').replace(/^.*@/, '')) || (a.pattern ?? '').localeCompare(b.pattern ?? ''));
  return order.map((step) => sorted.filter((line) => (line.gives.status ?? FIRST_STEP) === step)).filter((group) => group.length).map((group) => {
    const title = [t('rules.landsIn'), ' ', stepChip(group[0].gives.status ?? FIRST_STEP)];
    const rows = group.map((line): Child[] => [...after.map(({ key, cell }) => (key === 'then' ? alsoDone(line) : cell(line))), [editButton(line, listed), forgetButton(line, listed)]]);
    return Table({ title, columns: after.map(({ key, title: name }) => (key === 'then' && !lines.some((line) => line.forwardTo) ? t('attributes.values') : name)), widths, actions: t('common.actions'), stacked: true }, rows);
  });
}

/** The rules of a moment: one table, When first unless they all answer a conversation that starts, which are grouped by the step they give; or a line that says there is none yet. */
export function ruleTable(lines: SortingLine[], listed: Listed, foot: Child = null): Child {
  if (!lines.length) return Card({}, Text({ muted: true }, t('rules.noneYet')));
  const timed = lines.some((line) => line.on !== 'start');
  if (!timed) return byStep(lines, listed);
  const after = columnsOf(lines, listed);
  const rows = lines.map((line): Child[] => [when(line), ...after.map(({ cell }) => cell(line)), [editButton(line, listed), forgetButton(line, listed)]]);
  const columns = [t('rules.when'), ...after.map(({ title }) => title)];
  return Table({ columns, widths: after.map(({ key }) => WIDTHS[key]), actions: t('common.actions'), foot, stacked: true }, rows);
}
