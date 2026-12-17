// What a member says of a sender from a conversation to sort (decisions 0071, 0076, 0077): under its email, beside Reply, the steps that
// put a conversation away, and "always": that what this address writes, or what everyone at its domain writes, is put there, in the
// mailbox the conversation arrived in: what is to sort now, the conversation read among it, and what arrives from now on.
// And what a conversation says when a rule put it where it stands.

import { isUs } from '../../shared/email.ts';
import type { EmailSummary, EmailWithItsReply } from '../../shared/email.ts';
import { domainPattern } from '../../shared/rule.ts';
import { readMailboxes } from '../api/mailboxes.ts';
import { writeSortingLine, takeBackSortingLine } from '../api/rules.ts';
import { t } from '../i18n.ts';
import { run } from '../operation.ts';
import { FIRST_STEP, SINKS } from '../../shared/workflow.ts';
import type { StepKey } from '../../shared/workflow.ts';
import { guard } from './actions.ts';
import { iconOf, movesOf, nameOfStep } from './marks.ts';
import type { Done, ThreadMove } from './reading.ts';
import { Button, ButtonLink } from '../ui/atoms/button.ts';
import type { Child } from '../ui/dom.ts';
import { GroupedMenu } from '../ui/molecules/menu.ts';
import type { MenuChoice } from '../ui/molecules/menu.ts';
import { ThreadFootAside } from '../ui/molecules/thread-message.ts';
import { ruleDialog } from './line-dialog.ts';

/** So many steps that put a conversation away have a button each beside Reply; more of them are behind one. */
const SINKS_SHOWN = 2;

/** What Always did: how many conversations it moved, and how to take it back. */
interface Applied {
  count: number;
  undo: () => Promise<unknown>;
}

/**
 * Always means always (decision 0077): WriteSortingLine, for the mailbox the email arrived in, which the member may use since they read the
 * email, writes the line and applies the rule, the conversation read among what it moves. Taken back (TakeBackSortingLine), the line is as
 * it was, and what the rule moved and nobody moved since is to sort again.
 */
async function alwaysIn(email: EmailWithItsReply, pattern: string, sink: StepKey): Promise<Applied> {
  const mailbox = (await readMailboxes()).find((kept) => kept.email === email.mailbox);
  if (!mailbox) throw new Error(t('server.mailboxes.notFound'));
  const gives = { status: sink };
  const { line, was, changed, emails } = await run(writeSortingLine, { pattern, mailbox: mailbox.id, gives });
  return { count: changed, undo: () => run(takeBackSortingLine, line.id, { gives, was, emails }) };
}

/** What putting a conversation to sort away in a step is called: what the move that leads there says; the name of the step, when none does. */
const putting = (sink: StepKey): string => movesOf(FIRST_STEP).find((move) => move.to === sink)?.label ?? nameOfStep(sink);

/** The steps that put the conversation away, a member's move each: a button each, or one that lists them when they are many. */
function sinks(move: ThreadMove): Child {
  const choices = SINKS.map(({ key }) => ({ label: putting(key), icon: iconOf(key), onPick: () => move(key) }));
  if (choices.length > SINKS_SHOWN) return GroupedMenu(t('rules.setAside'), [{ title: t('workflow.otherSteps'), choices }], { size: 'medium', align: 'end' });
  return choices.map(({ label, icon, onPick }) => Button(label, { icon, onClick: onPick }));
}

/**
 * "Always", a group per step that puts a conversation away (decision 0074): this address, then everyone at its domain, each said by
 * its pattern alone. Each writes the line and has the rule applied, then says how many conversations it moved, with the way to take
 * it back; a failure is told.
 * Its button names the step while there is one; a rule written in full, which may give values too (decision 0081), and the way to
 * every sender end it.
 */
function always(started: EmailSummary, email: EmailWithItsReply, patterns: string[], done: Done): Child {
  const choice = (sink: StepKey, pattern: string): MenuChoice => ({
    label: pattern,
    icon: iconOf(sink),
    onPick: guard(async () => {
      const { count, undo } = await alwaysIn(email, pattern, sink);
      done(t(count === 1 ? 'rules.appliedToOne' : 'rules.applied', { count }), undo);
    }),
  });
  const groups = SINKS.map(({ key }) => ({ title: t('rules.always', { move: putting(key).toLocaleLowerCase() }), choices: patterns.map((pattern) => choice(key, pattern)) }));
  const write = { label: t('rules.writeRule'), icon: 'pencil' as const, onPick: guard(() => ruleDialog(started, { pattern: patterns[0]!, subject: null }, done)) };
  const list = { title: t('rules.title'), choices: [write, { label: t('rules.seeRules'), icon: 'list' as const, weight: 'quiet' as const, onPick: () => void (location.hash = '#/rules') }] };
  return GroupedMenu(groups.length === 1 ? groups[0]!.title : t('rules.alwaysOne'), [...groups, list], { size: 'medium', align: 'end' });
}

/**
 * What a conversation to sort that someone else started offers beside Reply (decision 0076): to put it away, and to have what its
 * sender starts put away, now and from now on; `done` follows that. Its sender is who wrote its first email, as the rule reads it
 * (decision 0077), whoever wrote since: what is offered is what moves the conversation read. Nothing for any other conversation,
 * nor in a workflow where no step puts a conversation away.
 */
export function setAside(started: EmailSummary, email: EmailWithItsReply, move: ThreadMove, done: Done): Child {
  const address = started.fromAddr.trim().toLowerCase();
  const domain = domainPattern(address);
  if (email.status !== FIRST_STEP || isUs(started) || !domain || SINKS.length === 0) return null;
  return ThreadFootAside(sinks(move), always(started, email, [address, domain], done));
}

/** What the sorting lines gave a conversation, said: where it stands, else values of it; nothing once a member moved it and changed them. */
const saidByRule = (email: EmailWithItsReply): string | null =>
  email.sortedBy === 'sorting' ? t('rules.sortedByLines') : Object.values(email.attributes).some((value) => value.rule === 'sorting') ? t('rules.valuedByLines') : null;

/**
 * What a conversation says when a rule put it where it stands, or gave it values: a quiet link to the rules, at the end of its
 * attributes, which says it in full as its tooltip and to a screen reader.
 */
export function sortedByRule(email: EmailWithItsReply): Child {
  const said = saidByRule(email);
  if (!said) return null;
  const mark = ButtonLink(t('rules.byRule'), { href: '#/rules', variant: 'ghost', size: 'small', icon: 'play', title: `${said} ${t('rules.seeRules')}` });
  mark.setAttribute('aria-label', `${said} ${t('rules.seeRules')}`);
  return mark;
}
