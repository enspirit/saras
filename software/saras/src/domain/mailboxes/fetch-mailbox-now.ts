// FetchMailboxNow — a member has a mailbox fetched, and waits for it: see fetch-mailbox.ts for
// what fetching does, which the software does of a mailbox that is to be fetched, and on its
// clock.
//
//   ReqPre   the member may use the mailbox
import { mailboxFor } from '../state/mailboxes.ts';
import type { Actor, World } from '../world.ts';
import type { SyncResult } from './fetch-mailbox.ts';

export const fetchMailboxNow = async (world: World, actor: Actor, mailboxId: unknown): Promise<SyncResult> =>
  world.fetching.syncAccount(await mailboxFor(world.db, actor, mailboxId));
