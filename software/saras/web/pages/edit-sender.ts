// Writing a line of the senders, or changing one (decision 0071): who it speaks of, an address, everyone at a domain or the
// addresses at a domain that a pattern says; the mailbox it holds for; and the step the conversations it speaks of go to. Saved, the
// rule is applied now, as Always does from a conversation (decision 0077), and the page says how many conversations it moved.

import type { Mailbox } from '../../shared/mailbox.ts';
import { domainOf, kindOfPattern } from '../../shared/rule.ts';
import type { PatternKind, SenderGiven, SenderLine } from '../../shared/rule.ts';
import { STEPS, givenByRule } from '../../shared/workflow.ts';
import type { StepKey } from '../../shared/workflow.ts';
import { readMailboxes } from '../api/mailboxes.ts';
import { applyRule, forgetSender, readSenders, sortSender } from '../api/rules.ts';
import { t } from '../i18n.ts';
import { run } from '../operation.ts';
import { isAdmin } from '../session.ts';
import { guard, SubmitForm, toast } from './actions.ts';
import { nameOfStep } from './marks.ts';
import { shell } from './shell.ts';
import { Button, ButtonLink } from '../ui/atoms/button.ts';
import { Input, Select } from '../ui/atoms/input.ts';
import { Card } from '../ui/molecules/card.ts';
import { Field } from '../ui/molecules/field.ts';
import { Actions } from '../ui/molecules/form.ts';
import { PageHeader } from '../ui/molecules/page-header.ts';
import { Page } from '../ui/organisms/page.ts';

const KINDS: PatternKind[] = ['address', 'domain', 'glob'];
const KIND_LABEL: Record<PatternKind, string> = { address: 'rules.kindAddress', domain: 'rules.kindDomain', glob: 'rules.kindGlob' };
const KIND_PLACEHOLDER: Record<PatternKind, string> = { address: 'ann@client.example', domain: 'client.example', glob: 'no-reply*@client.example' };

interface SenderFields {
  kind: HTMLSelectElement;
  who: HTMLInputElement;
  mailbox: HTMLSelectElement;
  goes: HTMLSelectElement;
}

/** What the member types for a line: a domain without its `@`, the rest as it is kept. */
const typed = (line: SenderLine | null): string => (line && kindOfPattern(line.pattern) === 'domain' ? (domainOf(line.pattern) ?? '') : (line?.pattern ?? ''));

/** The mailboxes a line may hold for: every one, for an administrator, then those the member may use. */
const mailboxChoices = (mailboxes: Mailbox[], line: SenderLine | null) => [
  ...(isAdmin() ? [{ value: '', label: t('rules.everyMailbox'), selected: line?.mailbox === null }] : []),
  ...mailboxes.map((mailbox) => ({ value: String(mailbox.id), label: mailbox.email, selected: line?.mailbox === mailbox.id })),
];

/** The steps a line may give: any but the one where a thread starts. Archived, for a new line. */
const stepChoices = (line: SenderLine | null) =>
  STEPS.filter(({ key }) => givenByRule(key)).map(({ key }) => ({ value: key, label: nameOfStep(key), selected: (line?.gives.status ?? 'ignored') === key }));

function senderFields(line: SenderLine | null, mailboxes: Mailbox[]): SenderFields {
  const kind = Select(KINDS.map((k) => ({ value: k, label: t(KIND_LABEL[k]), selected: (line ? kindOfPattern(line.pattern) : 'address') === k })));
  const who = Input({ required: true, maxLength: 200, value: typed(line), placeholder: KIND_PLACEHOLDER[kind.value as PatternKind] });
  kind.addEventListener('change', () => (who.placeholder = KIND_PLACEHOLDER[kind.value as PatternKind]));
  return { kind, who, mailbox: Select(mailboxChoices(mailboxes, line)), goes: Select(stepChoices(line)) };
}

/** The line as written: a domain gets its `@`, whatever was typed before it; the server says whether the pattern is one. */
function written(f: SenderFields): SenderGiven {
  const who = f.who.value.trim();
  const pattern = f.kind.value === 'domain' ? `@${who.replace(/^.*@/, '')}` : who;
  return { pattern, ...(f.mailbox.value ? { mailbox: Number(f.mailbox.value) } : {}), gives: { status: f.goes.value as StepKey } };
}

/** SortSender; a line whose pattern or mailbox changed is another line, and the one it was is taken away. Then ApplyRule, told. */
async function save(line: SenderLine | null, given: SenderGiven): Promise<void> {
  const kept = await run(sortSender, given);
  if (line && line.id !== kept.id) await run(forgetSender, line.id);
  const { changed } = await run(applyRule, 'senders');
  toast([t('rules.saved'), changed > 0 && t(changed === 1 ? 'rules.appliedToOne' : 'rules.applied', { count: changed })].filter(Boolean).join(' '));
  location.hash = '#/rules';
}

function senderForm(line: SenderLine | null, mailboxes: Mailbox[]): HTMLFormElement {
  const f = senderFields(line, mailboxes);
  const submit = Button(line ? t('common.save') : t('rules.create'), { variant: 'primary', type: 'submit' });
  return SubmitForm(submit, '…', () => save(line, written(f)),
    Card({ form: true }, Field(t('rules.who'), f.kind), Field(null, f.who, { hint: t('rules.whoHint') }), Field(t('rules.mailbox'), f.mailbox), Field(t('rules.given'), f.goes)),
    Actions(submit, ButtonLink(t('common.cancel'), { href: '#/rules' })),
  );
}

/** The form for a new line, or with `id` for one the member manages. */
export const editSenderPage = guard(async (id: number | null) => {
  const [lines, mailboxes] = await Promise.all([readSenders(), readMailboxes()]);
  const line = lines.find((l) => l.id === id && l.canManage) ?? null;
  shell(Page(
    PageHeader({ title: line ? t('rules.editTitle', { sender: line.pattern }) : t('rules.newTitle'), crumbs: [{ label: t('rules.title'), href: '#/rules' }] }),
    senderForm(line, mailboxes),
  ));
});
