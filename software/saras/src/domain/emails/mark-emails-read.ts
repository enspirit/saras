// MarkEmailsRead — a member read emails, those unfolded on their screen for a moment, or wants one read again: they are marked so in
// saras, for everyone who may use their mailbox, then in the mailbox itself, in the same request (decision 0112). No transaction is
// held while a mailbox is asked. A mailbox saras may not change, or that fails, is not told: what saras says stays, the failure is
// logged by numbers, and nothing is asked again.
import { errorKind } from '../../tooling/errors.ts';
import { log } from '../../tooling/log.ts';
import { mayChange } from '../mailboxes/computations/changing.ts';
import { mailboxById } from '../mailboxes/state/mailboxes.ts';
import { operation } from '../operation.ts';
import { accepted } from '../refusal.ts';
import type { Actor, Untransacted } from '../world.ts';
import { byMailbox, readGiven } from './computations/reading.ts';
import { markRead } from './state/reading.ts';
import type { Marked } from './state/reading.ts';

/** The mailbox told that these emails are read, or not, where it may be changed and watches a folder. */
async function tell(world: Untransacted, mailboxId: number, emails: Marked[], read: boolean): Promise<void> {
  const mailbox = await world.db.transaction((tx) => mailboxById(tx, mailboxId));
  const mark = world.mail.providerFor(mailbox).mark;
  if (!mark || !mailbox.folder || !mayChange(mailbox)) return;
  const messageIds = [...new Set(emails.flatMap(({ messageId }) => (messageId ? [messageId] : [])))];
  try {
    await mark({ messageIds, providerIds: emails.map(({ providerId }) => providerId), read, watched: mailbox.folder, archiveFolder: mailbox.archive_folder });
  } catch (e) {
    log.warn('mailbox.mark-failed', { mailbox: mailbox.id, kind: mailbox.kind, emails: emails.length, read, ...errorKind(e) });
  }
}

export const markEmailsRead = operation({
  name: 'MarkEmailsRead',
  transactionPolicy: 'within_call',
  call: async (world, actor: Actor, given: unknown): Promise<void> => {
    const { ids, read } = accepted(readGiven(given));
    const marked = await world.db.transaction((tx) => markRead(tx, actor, ids, read));
    for (const [mailbox, emails] of byMailbox(marked)) await tell(world, mailbox, emails, read);
  },
});
