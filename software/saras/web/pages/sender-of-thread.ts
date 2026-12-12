// What a member says of a sender from a conversation to sort (decision 0071): that what this address writes, or what everyone at
// its domain writes, is put away from now on, archived say, in the mailbox the conversation arrived in. The conversation read is
// put there with it, by the member; nothing else that is kept moves. And what a conversation says when a rule put it where it stands.

import type { EmailWithItsReply } from '../../shared/email.ts';
import { domainPattern } from '../../shared/rule.ts';
import { readMailboxes } from '../api/mailboxes.ts';
import { sortSender } from '../api/rules.ts';
import { t } from '../i18n.ts';
import { run } from '../operation.ts';
import { FIRST_STEP, SINKS } from '../../shared/workflow.ts';
import type { StepKey } from '../../shared/workflow.ts';
import { iconOf, movesOf, nameOfStep } from './marks.ts';
import { Notice } from '../ui/atoms/notice.ts';
import { Link } from '../ui/atoms/text.ts';
import type { Child } from '../ui/dom.ts';
import { Block } from '../ui/molecules/field.ts';
import type { PathChoice } from '../ui/molecules/workflow-path.ts';

/** SortSender, for the mailbox the email arrived in: the member may use it, since they read the email. */
async function fromNowOnIn(email: EmailWithItsReply, pattern: string, sink: StepKey): Promise<void> {
  const mailbox = (await readMailboxes()).find((kept) => kept.email === email.mailbox);
  if (!mailbox) throw new Error(t('server.mailboxes.notFound'));
  await run(sortSender, { pattern, mailbox: mailbox.id, gives: { status: sink } });
}

/** What the group of a sink is called: "always", and what the move that leads to it from a conversation to sort says; its name, when none does. */
const always = (sink: StepKey): string => t('rules.always', { move: movesOf(FIRST_STEP).find((move) => move.to === sink)?.label ?? nameOfStep(sink) });

/**
 * The choices a conversation to sort adds to the menu of its path, a group per step that puts a conversation away (decision 0074):
 * this address, then everyone at its domain, each said by its pattern alone. Each writes the line, then has the conversation put
 * there as a move of the member, which `move` makes and says.
 */
export function fromNowOn(email: EmailWithItsReply, move: (to: string, message: string) => Promise<void>): { title: string; choices: PathChoice[] }[] {
  const address = email.fromAddr.trim().toLowerCase();
  const domain = domainPattern(address);
  if (email.status !== FIRST_STEP || email.sent || !domain) return [];
  const choice = (sink: StepKey, pattern: string): PathChoice => ({
    label: pattern,
    icon: iconOf(sink),
    leadsTo: sink,
    onPick: async () => {
      await fromNowOnIn(email, pattern, sink);
      await move(sink, t('rules.fromNowOn', { step: nameOfStep(sink), sender: pattern }));
    },
  });
  return SINKS.map(({ key }) => ({ title: always(key), choices: [choice(key, address), choice(key, domain)] }));
}

/** What a conversation says when a rule put it where it stands, with the way to the rule; nothing once a member moved it. */
export const sortedByRule = (email: EmailWithItsReply): Child => email.sortedBy === 'senders' && Block(Notice('info', t('rules.sortedBySenders'), ' ', Link(t('rules.seeSenders'), '#/rules')));
