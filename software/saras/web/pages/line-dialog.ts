// The dialog of a sorting line (decision 0081), where it is written: on the page of the sorting rules, and where an email is read.
// An email somebody else wrote, in any conversation, offers the line of its address or of everyone at its domain, which starts from
// that pattern, the mailbox the email arrived in, and what a line kept for them there gives already. Saved, the rule is applied, as
// Always applies it (decision 0077), and what it changed is told, with the way to take it back.

import { isUs } from '../../shared/email.ts';
import type { EmailSummary } from '../../shared/email.ts';
import { domainPattern } from '../../shared/rule.ts';
import type { SortingLine, SortingLineWritten } from '../../shared/rule.ts';
import { readMailboxes } from '../api/mailboxes.ts';
import { readSortingLines, writeSortingLine, takeBackSortingLine } from '../api/rules.ts';
import { t } from '../i18n.ts';
import { run } from '../operation.ts';
import { guard, messageOf } from './actions.ts';
import type { Done } from './reading.ts';
import { senderFields, senderFieldsShown, written } from './line-fields.ts';
import type { LineStart } from './line-fields.ts';
import type { Child } from '../ui/dom.ts';
import { formDialog } from '../ui/molecules/dialog.ts';
import { GroupedMenu } from '../ui/molecules/menu.ts';

/** What the dialog starts from: the line kept for this pattern in the mailbox of the email, which the member manages; else the pattern alone, which gives nothing yet. */
async function startOf(email: EmailSummary, pattern: string): Promise<{ start: LineStart; line: SortingLine | null }> {
  const [mailboxes, lines] = await Promise.all([readMailboxes(), readSortingLines()]);
  const mailbox = mailboxes.find((kept) => kept.email === email.mailbox)?.id;
  const line = lines.find((kept) => kept.pattern === pattern && kept.mailbox === mailbox && kept.canManage) ?? null;
  return { start: line ?? { pattern, mailbox, gives: {} }, line };
}

/** What saving did, said: that it is saved, and how many conversations the rule changed. */
const saidOf = ({ changed }: SortingLineWritten): string => [t('rules.saved'), changed > 0 && t(changed === 1 ? 'rules.appliedToOne' : 'rules.applied', { count: changed })].filter(Boolean).join(' ');

/** Undo, where it puts back what was: not for a line whose pattern or mailbox changed, which replaced another that Undo would not bring back. */
const undoOf = (sorted: SortingLineWritten, line: SortingLine | null): (() => Promise<unknown>) | undefined =>
  line && line.id !== sorted.line.id ? undefined : () => run(takeBackSortingLine, sorted.line.id, { gives: sorted.line.gives, was: sorted.was, emails: sorted.emails });

/**
 * The dialog of a line, a new one or `line`, which the member manages: WriteSortingLine once confirmed, replacing `line` when its pattern
 * or mailbox changed; then `done` says what it did, with TakeBackSortingLine to take it back.
 */
export async function lineDialog(start: LineStart, line: SortingLine | null, title: string, done: Done): Promise<void> {
  const fields = senderFields(start, await readMailboxes());
  const answer: { sorted?: SortingLineWritten } = {};
  const submit = (): Promise<string | null> => run(writeSortingLine, { ...written(fields), ...(line ? { replacing: line.id } : {}) }).then((sorted) => ((answer.sorted = sorted), null), messageOf);
  const saved = await formDialog({ title, confirmLabel: line ? t('common.save') : t('rules.createRule'), cancelLabel: t('common.cancel'), fields: senderFieldsShown(fields), submit });
  if (saved && answer.sorted) done(saidOf(answer.sorted), undoOf(answer.sorted, line));
}

/** The dialog of the line of a pattern, from an email: the line kept for it, or a new one. */
export async function ruleDialog(email: EmailSummary, pattern: string, done: Done): Promise<void> {
  const { start, line } = await startOf(email, pattern);
  await lineDialog(start, line, line ? t('rules.editTitle', { sender: pattern }) : t('rules.ruleTitle', { sender: pattern }), done);
}

/**
 * What an email somebody else wrote offers of its sender, beside Reply once it is unfolded: a rule for this address, or for everyone
 * at its domain. Nothing for an email of ours, which no rule reads, nor for a sender with no address.
 */
export function aboutSender(email: EmailSummary, done: Done): Child {
  const address = email.fromAddr.trim().toLowerCase();
  const domain = domainPattern(address);
  if (isUs(email) || !domain) return null;
  const choice = (pattern: string) => ({ label: pattern, icon: 'play' as const, onPick: guard(() => ruleDialog(email, pattern, done)) });
  return GroupedMenu(t('rules.ofSender'), [{ title: t('rules.ruleFor'), choices: [choice(address), choice(domain)] }], { variant: 'tool', size: 'medium', icon: 'ellipsis', align: 'end' });
}
