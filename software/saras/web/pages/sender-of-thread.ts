// What a member says of a sender from a conversation to sort (decision 0071): that what this address writes, or what everyone at
// its domain writes, is archived from now on, in the mailbox the conversation arrived in. The conversation read is archived with
// it, by the member; nothing else that is kept moves. And what a conversation says when a rule put it where it stands.

import type { EmailWithItsReply } from '../../shared/email.ts';
import { domainPattern } from '../../shared/rule.ts';
import { readMailboxes } from '../api/mailboxes.ts';
import { sortSender } from '../api/rules.ts';
import { t } from '../i18n.ts';
import { run } from '../operation.ts';
import { FIRST_STEP } from '../../shared/workflow.ts';
import { Notice } from '../ui/atoms/notice.ts';
import { Link } from '../ui/atoms/text.ts';
import type { Child } from '../ui/dom.ts';
import { Block } from '../ui/molecules/field.ts';
import type { PathChoice } from '../ui/molecules/workflow-path.ts';

/** The step a sender's conversations are given from the conversations to sort: archived. */
const ARCHIVED = 'ignored';

/** SortSender, for the mailbox the email arrived in: the member may use it, since they read the email. */
async function archiveFromNowOn(email: EmailWithItsReply, pattern: string): Promise<void> {
  const mailbox = (await readMailboxes()).find((kept) => kept.email === email.mailbox);
  if (!mailbox) throw new Error(t('server.mailboxes.notFound'));
  await run(sortSender, { pattern, mailbox: mailbox.id, gives: { status: ARCHIVED } });
}

/**
 * The choices a conversation to sort adds to the menu of its path: this address, then everyone at its domain. Each writes the line,
 * then has the conversation archived as a move of the member, which `move` makes and says.
 */
export function fromNowOn(email: EmailWithItsReply, move: (to: string, message: string) => Promise<void>): { title: string; choices: PathChoice[] } | undefined {
  const address = email.fromAddr.trim().toLowerCase();
  const domain = domainPattern(address);
  if (email.status !== FIRST_STEP || email.sent || !domain) return undefined;
  const choice = (pattern: string, label: string): PathChoice => ({
    label,
    icon: 'archive',
    leadsTo: ARCHIVED,
    onPick: async () => {
      await archiveFromNowOn(email, pattern);
      await move(ARCHIVED, t('rules.archivedFromNowOn', { sender: pattern }));
    },
  });
  return { title: t('rules.fromNowOn'), choices: [choice(address, t('rules.archiveAddress', { sender: address })), choice(domain, t('rules.archiveDomain', { domain }))] };
}

/** What a conversation says when a rule put it where it stands, with the way to the rule; nothing once a member moved it. */
export const sortedByRule = (email: EmailWithItsReply): Child => email.sortedBy === 'senders' && Block(Notice('info', t('rules.sortedBySenders'), ' ', Link(t('rules.seeSenders'), '#/rules')));
