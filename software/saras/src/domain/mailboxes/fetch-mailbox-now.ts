// FetchMailboxNow — a member has a mailbox fetched, and waits for it: see fetch-mailbox.ts for
// what fetching does, which the software does of a mailbox that is to be fetched, and on its
// clock. It reads what the software's fetch reads, what entered the folders since their mark
// first, and starts no reading backward of its own; only the minute saras leaves between two
// fetches does not hold it (decision 0065). From the top is FetchMailboxFromTheTop. The member is
// told when the oldest email it brought came in, so that what it brought can be highlighted.
import { operation } from '../operation.ts';
import { mailboxFor } from './state/mailboxes.ts';
import type { Actor } from '../world.ts';
import type { SyncResult } from './fetch-mailbox.ts';
import { lastKept, oldestKeptAfter } from '../emails/state/changes.ts';

export const fetchMailboxNow = operation({
  name: 'FetchMailboxNow',
  transactionPolicy: 'within_call',
  call: async ({ db, fetching }, actor: Actor, mailboxId: unknown): Promise<SyncResult> => {
    const mailbox = await db.transaction((tx) => mailboxFor(tx, actor, mailboxId));
    const before = await db.transaction((tx) => lastKept(tx, mailbox.id));
    const fetched = await fetching.syncAccount(mailbox, 'member');
    const oldest = fetched.fetched ? await db.transaction((tx) => oldestKeptAfter(tx, mailbox.id, before)) : null;
    return { ...fetched, oldest: oldest?.toISOString() ?? null };
  },
});
