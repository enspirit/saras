// The dialog of a sorting line (decision 0081), where it is written: on the page of the sorting rules, and where an email is read.
// An email somebody else wrote, in any conversation, offers the line of its address or of everyone at its domain, which starts from
// that pattern, the mailbox the email arrived in, and what a line kept for them there gives already. Always, which the notice offers once a
// conversation to sort is put away, opens it too (decision 0122). Saved, the rule is applied (decision 0077), and what it changed is
// told, with the way to take it back.

import { isUs } from '../../shared/email.ts';
import type { EmailWithItsReply } from '../../shared/email.ts';
import { domainPattern, inTheMailbox } from '../../shared/rule.ts';
import { subjectCompared, subjectWithoutPrefixes, wordsWritten } from '../../shared/subject.ts';
import type { SortingLine, SortingLineWritten } from '../../shared/rule.ts';
import { readMailboxes } from '../api/mailboxes.ts';
import { readSortingLines, writeSortingLine, takeBackSortingLine } from '../api/rules.ts';
import { t } from '../i18n.ts';
import { run } from '../operation.ts';
import { guard, messageOf } from './actions.ts';
import type { Done } from './reading.ts';
import { lineFields, lineFieldsShown, written } from './line-fields.ts';
import type { LineStart } from './line-fields.ts';
import { lineName } from './line-fields.ts';
import type { Child } from '../ui/dom.ts';
import { formDialog } from '../ui/molecules/dialog.ts';
import { GroupedMenu } from '../ui/molecules/menu.ts';
import type { MenuChoice } from '../ui/molecules/menu.ts';

/** The email a line is written from: who wrote it, its subject, where it arrived, and whether it is a newsletter, once it was read whole. */
type From = Pick<EmailWithItsReply, 'fromAddr' | 'side' | 'subject' | 'mailbox'> & { newsletter?: boolean };

/** What a line is written for: who began the thread, words of its subject, whether it is a newsletter, or several. */
export interface Speaking {
  pattern: string | null;
  subject: string | null;
  newsletter?: boolean;
}

/** Whether a line's words are those of an email, as the server keeps them: in lower case, whatever their accents. */
const sameWords = (kept: string | null, words: string | null): boolean => (kept === null || words === null ? kept === words : subjectCompared(kept) === subjectCompared(words));

/** What the dialog starts from: the line kept for these conditions in the mailbox of the email, which the member manages; else the conditions alone, which give nothing yet. */
async function startOf(email: Pick<From, 'mailbox'>, { pattern, subject, newsletter = false }: Speaking): Promise<{ start: LineStart; line: SortingLine | null }> {
  const [mailboxes, lines] = await Promise.all([readMailboxes(), readSortingLines()]);
  const mailbox = mailboxes.find((kept) => kept.email === email.mailbox)?.id;
  const same = (kept: SortingLine): boolean => kept.on === 'start' && kept.pattern === pattern && sameWords(kept.subject, subject) && kept.sentTo === null && kept.newsletter === newsletter && !kept.machine && !kept.person && kept.mailbox === mailbox;
  const line = lines.find((kept) => same(kept) && kept.canManage) ?? null;
  return { start: line ?? { pattern, subject, newsletter, mailbox, gives: {} }, line };
}

/** What saving did, said: that it is saved, and how many conversations the rule changed. */
const saidOf = ({ changed, line }: SortingLineWritten): string => [t(inTheMailbox(line) ? 'rules.savedMailbox' : 'rules.saved'), changed > 0 && t(changed === 1 ? 'rules.appliedToOne' : 'rules.applied', { count: changed })].filter(Boolean).join(' ');

/** Undo, where it puts back what was: not for a line whose conditions or mailbox changed, which replaced another that Undo would not bring back; nor for a case of the mailbox, which did nothing yet. */
const undoOf = (sorted: SortingLineWritten, line: SortingLine | null): (() => Promise<unknown>) | undefined =>
  inTheMailbox(sorted.line) || (line && line.id !== sorted.line.id) ? undefined : () => run(takeBackSortingLine, sorted.line.id, { gives: sorted.line.gives, was: sorted.was, emails: sorted.emails });

/**
 * The dialog of a line, a new one or `line`, which the member manages: WriteSortingLine once confirmed, replacing `line` when its conditions
 * or mailbox changed; then `done` says what it did, with TakeBackSortingLine to take it back.
 */
export async function lineDialog(start: LineStart, line: SortingLine | null, title: string, done: Done): Promise<void> {
  const fields = lineFields(start, await readMailboxes());
  const answer: { sorted?: SortingLineWritten } = {};
  const submit = (): Promise<string | null> => run(writeSortingLine, { ...written(fields), ...(line ? { replacing: line.id } : {}) }).then((sorted) => ((answer.sorted = sorted), null), messageOf);
  const saved = await formDialog({ title, confirmLabel: line ? t('common.save') : t(fields.effect ? 'rules.addCase' : 'rules.createRule'), cancelLabel: t('common.cancel'), fields: lineFieldsShown(fields), wide: true, submit });
  if (saved && answer.sorted) done(saidOf(answer.sorted), undoOf(answer.sorted, line));
}

/**
 * The dialog of the line of these conditions, from an email: the line kept for them, or a new one; `asked`, what the member already
 * chose, such as Always (decision 0103), is filled in over it, and nothing is written until they confirm.
 */
export async function ruleDialog(email: Pick<From, 'mailbox'>, speaking: Speaking, done: Done, asked: Pick<LineStart, 'on' | 'gives'> | null = null): Promise<void> {
  const { start: kept, line } = await startOf(email, speaking);
  const start = asked ? { ...kept, on: asked.on, gives: { ...kept.gives, ...asked.gives } } : kept;
  await lineDialog(start, line, t(line ? 'rules.editTitle' : 'rules.ruleTitle', { line: lineName(speaking) }), done);
}

/** The words a line of the subject of an email starts from, without its Re: or Fwd:, and how a menu names them: their first words. */
const wordsOf = (email: From): { words: string; label: string } => {
  const words = wordsWritten(subjectWithoutPrefixes(email.subject));
  return { words, label: words.length > 48 ? `${words.slice(0, 47)}…` : words };
};

/**
 * The rules an email somebody else wrote offers, beside Reply once it is unfolded: a rule for this address or for everyone at its
 * domain, for its subject, or for every newsletter when it is one (decision 0126). None for an email of ours, which no rule reads, nor for a sender
 * with no address. A rule reads the first email of a thread: one written from a later email speaks of the threads such an email
 * begins, which may not be the one it is read in.
 */
function rulesOf(email: From, done: Done): { title: string; choices: MenuChoice[] }[] {
  const address = email.fromAddr.trim().toLowerCase();
  const domain = domainPattern(address);
  if (isUs(email) || !domain) return [];
  const choice = (label: string, speaking: Speaking) => ({ label, icon: 'play' as const, onPick: guard(() => ruleDialog(email, speaking, done)) });
  const { words, label } = wordsOf(email);
  const ofSubject = words ? [choice(label, { pattern: null, subject: words })] : [];
  const ofNewsletters = email.newsletter ? [choice(t('rules.everyNewsletter'), { pattern: null, subject: null, newsletter: true })] : [];
  const ofSender = [choice(address, { pattern: address, subject: null }), choice(domain, { pattern: domain, subject: null })];
  return [{ title: t('rules.ruleFor'), choices: [...ofSender, ...ofSubject, ...ofNewsletters] }];
}

/** The rules a conversation someone else began offers at its foot, beside Reply (decision 0130): those of its first email, in a menu under its name. */
export function rulesMenu(email: From, done: Done): Child {
  const rules = rulesOf(email, done);
  return rules.length ? GroupedMenu(t('rules.makeRule'), rules, { size: 'medium', align: 'end' }) : null;
}

/**
 * The menu of an email unfolded, beside Reply: `first`, what a small screen offers there that a wide one shows elsewhere (Mark as unread, on the newest
 * email received), then `always`, what every screen offers there (its Details), then its rules. Nothing where it offers none; on a small screen only
 * where its rules and `always` are none.
 */
export function emailMenu(email: From, done: Done, first: MenuChoice[] = [], always: MenuChoice[] = []): Child {
  const rules = rulesOf(email, done);
  const own = [...first, ...always];
  const groups = [...(own.length ? [{ title: '', choices: own }] : []), ...rules];
  if (!groups.length) return null;
  return GroupedMenu(t(own.length ? 'reading.moreOfEmail' : 'rules.ofSender'), groups, { variant: 'tool', size: 'medium', icon: 'ellipsis', align: 'end', smallScreen: !rules.length && !always.length });
}
