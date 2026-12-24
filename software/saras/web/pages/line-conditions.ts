// The conditions of a sorting line: a list one adds to, where only
// those the line has are there and the others are offered (decision 0097). Who wrote, as an address, everyone at a domain or a
// pattern; words of the subject; newsletters; the mailbox it holds for. None of them is shown for a line that does not have it,
// so a new kind of condition is one more choice of Add a condition, and not one more field in every dialog. Who wrote is one condition
// among the others (decision 0126).

import { domainOf, kindOfPattern } from '../../shared/rule.ts';
import type { PatternKind } from '../../shared/rule.ts';
import type { Mailbox } from '../../shared/mailbox.ts';
import { t } from '../i18n.ts';
import { isAdmin } from '../session.ts';
import { Input, Select, TextLine } from '../ui/atoms/input.ts';
import { Muted } from '../ui/atoms/text.ts';
import { ConditionList } from '../ui/molecules/condition-list.ts';
import type { Condition, ConditionListHandle } from '../ui/molecules/condition-list.ts';
import type { LineStart } from './line-fields.ts';

const KINDS: PatternKind[] = ['address', 'domain', 'glob'];
const KIND_LABEL: Record<PatternKind, string> = { address: 'rules.kindAddress', domain: 'rules.kindDomain', glob: 'rules.kindGlob' };
const KIND_PLACEHOLDER: Record<PatternKind, string> = { address: 'ann@client.example', domain: 'client.example', glob: 'no-reply*@client.example' };

/** The controls of the conditions, and the list that shows those the line has. */
export interface LineConditions {
  kind: HTMLSelectElement;
  who: HTMLInputElement;
  subject: HTMLTextAreaElement;
  mailbox: HTMLSelectElement;
  list: ConditionListHandle;
}

/** What the member types for a line: a domain without its `@`, the rest as it is kept. */
const typed = (pattern: string | null | undefined): string => (pattern && kindOfPattern(pattern) === 'domain' ? (domainOf(pattern) ?? '') : (pattern ?? ''));
const kindOf = (pattern: string | null | undefined): PatternKind => (pattern ? kindOfPattern(pattern) : 'address');

/** The mailboxes a line may hold for: the member's own; every one is the line without this condition, which only an administrator may write. */
const mailboxChoices = (mailboxes: Mailbox[], start: LineStart) => mailboxes.map((mailbox) => ({ value: String(mailbox.id), label: mailbox.email, selected: start.mailbox === mailbox.id }));

/** The conditions a line starts with: those it has; a member who is not an administrator always says the mailbox. */
const presentOf = (start: LineStart): string[] => [
  start.pattern !== null && 'who', start.subject && 'subject', start.newsletter && 'newsletter', start.machine && 'machine', start.person && 'person', (typeof start.mailbox === 'number' || !isAdmin()) && 'mailbox',
].filter((key): key is string => typeof key === 'string');

/** Each condition: its name, the word that links it to its value, and the control that holds it. */
function conditionsOf(c: Omit<LineConditions, 'list'>): Condition[] {
  const group = t('boards.groupEmail');
  return [
    { key: 'who', name: t('rules.from'), verb: c.kind, control: c.who, group },
    { key: 'subject', name: t('rules.subject'), verb: '', control: c.subject, group },
    { key: 'newsletter', name: t('rules.newsletter'), verb: '', control: Muted(t('rules.newsletterHow')), group },
    { key: 'machine', name: t('rules.machine'), verb: '', control: Muted(t('rules.machineHow')), group },
    { key: 'person', name: t('rules.person'), verb: '', control: Muted(t('rules.personHow')), group, without: ['newsletter', 'machine'] },
    { key: 'mailbox', name: t('rules.mailbox'), verb: '', control: c.mailbox, group },
  ];
}

/** The condition only a rule on a conversation that starts has: the email carries a file (decision 0154). */
export const filesCondition = (): Condition => ({ key: 'files', name: t('rules.files'), verb: '', control: Muted(t('rules.filesHow')), group: t('boards.groupEmail') });

/** `more` are conditions only some lines have, offered first, with those of them the line starts with: the values a stay asks (line-having.ts). */
export function lineConditions(start: LineStart, mailboxes: Mailbox[], more: { conditions: Condition[]; present: string[]; emptyText?: string }): LineConditions {
  const kind = Select(KINDS.map((k) => ({ value: k, label: t(KIND_LABEL[k]), selected: kindOf(start.pattern) === k })), { 'aria-label': t('rules.from') });
  const who = Input({ maxLength: 200, value: typed(start.pattern), 'aria-label': t('rules.from') });
  const subject = TextLine({ maxLength: 200, value: start.subject ?? '', placeholder: t('rules.subjectPlaceholder'), 'aria-label': t('rules.subject') });
  const mailbox = Select(mailboxChoices(mailboxes, start), { 'aria-label': t('rules.mailbox') });
  const shown = (): void => void (who.placeholder = KIND_PLACEHOLDER[kind.value as PatternKind]);
  kind.addEventListener('change', shown);
  shown();
  const controls = { kind, who, subject, mailbox };
  const list = ConditionList({
    conditions: [...more.conditions, ...conditionsOf(controls)], present: [...more.present, ...presentOf(start)],
    addLabel: t('boards.addCondition'), removeLabel: (name) => t('boards.removeCondition', { name }), emptyText: more.emptyText ?? t('rules.noCondition'),
  });
  return { ...controls, list };
}

/** What the conditions there say: who, as a pattern (a domain gets its `@`), words of the subject, newsletters, what a machine sent, the mailbox; nothing of a condition taken away. */
export function conditionsWritten(c: LineConditions): { pattern?: string; subject?: string; newsletter?: true; machine?: true; person?: true; files?: true; mailbox?: number } {
  const there = new Set(c.list.present());
  const [who, subject] = [c.who.value.trim(), c.subject.value.trim()];
  const pattern = c.kind.value === 'domain' ? `@${who.replace(/^.*@/, '')}` : who;
  return {
    ...(there.has('who') ? { pattern } : {}), ...(there.has('subject') && subject ? { subject } : {}),
    ...(there.has('newsletter') ? { newsletter: true as const } : {}), ...(there.has('machine') ? { machine: true as const } : {}), ...(there.has('person') ? { person: true as const } : {}), ...(there.has('files') ? { files: true as const } : {}), ...(there.has('mailbox') && c.mailbox.value ? { mailbox: Number(c.mailbox.value) } : {}),
  };
}
