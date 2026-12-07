// FetchMailboxNow — a member has a mailbox fetched, and waits for it: see fetch-mailbox.ts for
// what fetching does, which the software does of a mailbox that is to be fetched, and on its
// clock.
//
//   ReqPre   the member may use the mailbox
import { operation } from '../operation.ts';
import { mailboxFor } from '../state/mailboxes.ts';
import type { Actor } from '../world.ts';
import type { SyncResult } from './fetch-mailbox.ts';

export const fetchMailboxNow = operation({
  name: 'FetchMailboxNow',
  transactionPolicy: 'within_call',
  call: async ({ db, fetching }, actor: Actor, mailboxId: unknown): Promise<SyncResult> => fetching.syncAccount(await db.transaction((tx) => mailboxFor(tx, actor, mailboxId))),
});
