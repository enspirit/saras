// FetchMailboxNow — a member has a mailbox fetched, and waits for it: see fetch-mailbox.ts for
// what fetching does, which the software does of a mailbox that is to be fetched, and on its
// clock. It reads what the software's fetch reads, what entered the folders since their mark
// first, and starts no reading backward of its own; only the minute saras leaves between two
// fetches does not hold it (decision 0065). From the top is FetchMailboxFromTheTop.
import { operation } from '../operation.ts';
import { mailboxFor } from './state/mailboxes.ts';
import type { Actor } from '../world.ts';
import type { SyncResult } from './fetch-mailbox.ts';

export const fetchMailboxNow = operation({
  name: 'FetchMailboxNow',
  transactionPolicy: 'within_call',
  call: async ({ db, fetching }, actor: Actor, mailboxId: unknown): Promise<SyncResult> => fetching.syncAccount(await db.transaction((tx) => mailboxFor(tx, actor, mailboxId)), 'member'),
});
