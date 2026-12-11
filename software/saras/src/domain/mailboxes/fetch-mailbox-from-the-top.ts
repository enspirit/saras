// FetchMailboxFromTheTop — the one who manages a mailbox has its folders read again from their
// top, and waits for it: what a mark cannot see is brought now, which the software brings on its
// own within the day (decision 0065). See fetch-mailbox.ts for what fetching does.
import { mayManage } from './computations/mailboxes.ts';
import { operation } from '../operation.ts';
import { accepted } from '../refusal.ts';
import { mailboxFor } from './state/mailboxes.ts';
import type { Actor } from '../world.ts';
import type { SyncResult } from './fetch-mailbox.ts';

export const fetchMailboxFromTheTop = operation({
  name: 'FetchMailboxFromTheTop',
  transactionPolicy: 'within_call',
  call: async ({ db, fetching }, actor: Actor, mailboxId: unknown): Promise<SyncResult> => {
    const mailbox = await db.transaction((tx) => mailboxFor(tx, actor, mailboxId));
    accepted(mayManage(actor, mailbox));
    return fetching.syncAccount(mailbox, 'top');
  },
});
