// The senders, the rule every organisation has (decision 0071): a table, a line per sender, with what the conversations it starts
// are given, the mailbox the line holds for and who wrote it. A line is written from a conversation to sort (sender-of-thread.ts), or
// here (edit-sender.ts), changed and taken away here.

import type { Mailbox } from '../../shared/mailbox.ts';
import type { SenderLine } from '../../shared/rule.ts';
import { readMailboxes } from '../api/mailboxes.ts';
import { forgetSender, readSenders } from '../api/rules.ts';
import { t } from '../i18n.ts';
import { run } from '../operation.ts';
import { ActionButton, confirmAction, guard } from './actions.ts';
import { nameOfStep, steps } from './marks.ts';
import { shell } from './shell.ts';
import { ButtonLink } from '../ui/atoms/button.ts';
import { Code, Muted } from '../ui/atoms/text.ts';
import { ValueChip } from '../ui/atoms/value-chip.ts';
import type { Child } from '../ui/dom.ts';
import { EmptyState } from '../ui/molecules/empty-state.ts';
import { PageHeader } from '../ui/molecules/page-header.ts';
import { Table } from '../ui/molecules/table.ts';
import { Page } from '../ui/organisms/page.ts';

/** The step a line gives, as the chip of its value; nothing for a line that gives values alone. */
const given = ({ gives }: SenderLine): Child => gives.status && ValueChip(nameOfStep(gives.status), { color: steps().find((step) => step.key === gives.status)?.color });

/** The mailbox a line holds for, by its address; every mailbox, when it names none. */
const heldFor = (line: SenderLine, mailboxes: Mailbox[]): Child => (line.mailbox === null ? Muted(t('rules.everyMailbox')) : mailboxes.find((mailbox) => mailbox.id === line.mailbox)?.email ?? '');

/** ForgetSender, once confirmed. */
const forgetButton = (line: SenderLine): Child => line.canManage && ActionButton(t('rules.forget'), '…', async () => {
  if (!(await confirmAction(t('rules.confirmForget', { sender: line.pattern }), t('rules.forget')))) return;
  await run(forgetSender, line.id);
  void sendersPage();
}, { variant: 'danger', size: 'small', icon: 'trash', iconOnly: true });

/** Change the line, where the member manages it. */
const editLink = (line: SenderLine): Child => line.canManage && ButtonLink(t('common.edit'), { href: `#/rules/edit/${line.id}`, size: 'small' });

const lineRow = (mailboxes: Mailbox[]) => (line: SenderLine): Child[] => [Code(line.pattern), given(line), heldFor(line, mailboxes), line.by ?? Muted(t('rules.byNobody')), [editLink(line), forgetButton(line)]];

export const sendersPage = guard(async () => {
  const [lines, mailboxes] = await Promise.all([readSenders(), readMailboxes()]);
  shell(Page(
    PageHeader({ title: t('rules.title'), intro: t('rules.intro') }, ButtonLink(t('rules.new'), { href: '#/rules/new', variant: 'primary' })),
    lines.length
      ? Table({ columns: [t('rules.sender'), t('rules.given'), t('rules.mailbox'), t('rules.by')], actions: t('common.actions') }, lines.map(lineRow(mailboxes)))
      : EmptyState(t('rules.none'), { icon: 'play' }),
  ));
});
