// What a member says of a sender from a conversation to sort (decisions 0071, 0076): under its email, beside Reply, the steps that
// put a conversation away, and "always": that what this address writes, or what everyone at its domain writes, is put there from
// now on, in the mailbox the conversation arrived in. The conversation read is put there with it, by the member; nothing else that
// is kept moves. And what a conversation says when a rule put it where it stands.

import type { EmailWithItsReply } from '../../shared/email.ts';
import { domainPattern } from '../../shared/rule.ts';
import { readMailboxes } from '../api/mailboxes.ts';
import { sortSender } from '../api/rules.ts';
import { t } from '../i18n.ts';
import { run } from '../operation.ts';
import { FIRST_STEP, SINKS } from '../../shared/workflow.ts';
import type { StepKey } from '../../shared/workflow.ts';
import { guard } from './actions.ts';
import { iconOf, movesOf, nameOfStep } from './marks.ts';
import type { ThreadMove } from './reading.ts';
import { Button } from '../ui/atoms/button.ts';
import { Notice } from '../ui/atoms/notice.ts';
import { Link } from '../ui/atoms/text.ts';
import type { Child } from '../ui/dom.ts';
import { Block } from '../ui/molecules/field.ts';
import { GroupedMenu } from '../ui/molecules/menu.ts';
import type { MenuChoice } from '../ui/molecules/menu.ts';
import { ThreadFootAside } from '../ui/molecules/thread-message.ts';

/** So many steps that put a conversation away have a button each beside Reply; more of them are behind one. */
const SINKS_SHOWN = 2;

/** SortSender, for the mailbox the email arrived in: the member may use it, since they read the email. */
async function fromNowOnIn(email: EmailWithItsReply, pattern: string, sink: StepKey): Promise<void> {
  const mailbox = (await readMailboxes()).find((kept) => kept.email === email.mailbox);
  if (!mailbox) throw new Error(t('server.mailboxes.notFound'));
  await run(sortSender, { pattern, mailbox: mailbox.id, gives: { status: sink } });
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
 * its pattern alone. Each writes the line, then has the conversation put there as a move of the member; a failure is told, and moves nothing.
 * Its button names the step while there is one, and the way to every sender ends it.
 */
function always(email: EmailWithItsReply, patterns: string[], move: ThreadMove): Child {
  const choice = (sink: StepKey, pattern: string): MenuChoice => ({
    label: pattern,
    icon: iconOf(sink),
    onPick: guard(async () => {
      await fromNowOnIn(email, pattern, sink);
      await move(sink, t('rules.fromNowOn', { step: nameOfStep(sink), sender: pattern }));
    }),
  });
  const groups = SINKS.map(({ key }) => ({ title: t('rules.always', { move: putting(key).toLocaleLowerCase() }), choices: patterns.map((pattern) => choice(key, pattern)) }));
  const list = { title: t('rules.title'), choices: [{ label: t('rules.seeSenders'), icon: 'list' as const, weight: 'quiet' as const, onPick: () => void (location.hash = '#/rules') }] };
  return GroupedMenu(groups.length === 1 ? groups[0]!.title : t('rules.alwaysOne'), [...groups, list], { size: 'medium', align: 'end' });
}

/**
 * What a conversation to sort that someone else started offers beside Reply (decision 0076): to put it away, and to have what its
 * sender starts put away from now on. Nothing for any other conversation, nor in a workflow where no step puts a conversation away.
 */
export function setAside(email: EmailWithItsReply, move: ThreadMove): Child {
  const address = email.fromAddr.trim().toLowerCase();
  const domain = domainPattern(address);
  if (email.status !== FIRST_STEP || email.sent || !domain || SINKS.length === 0) return null;
  return ThreadFootAside(sinks(move), always(email, [address, domain], move));
}

/** What a conversation says when a rule put it where it stands, with the way to the rule; nothing once a member moved it. */
export const sortedByRule = (email: EmailWithItsReply): Child => email.sortedBy === 'senders' && Block(Notice('info', t('rules.sortedBySenders'), ' ', Link(t('rules.seeSenders'), '#/rules')));
