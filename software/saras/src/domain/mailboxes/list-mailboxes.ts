// ListMailboxes — observation: the mailboxes a member may use, shared ones first, with what each
// watches, how its last fetch went, whether the member manages it, and how many of its emails are
// to handle.
import type { Mailbox } from '../../../shared/mailbox.ts';
import { decodeProblem } from '../../tooling/messages.ts';
import { manages } from '../computations/mailboxes.ts';
import { operation } from '../operation.ts';
import { mailboxesListed } from '../state/mailboxes.ts';
import type { Actor } from '../world.ts';

export const listMailboxes = operation({
  name: 'ListMailboxes',
  call: async ({ db, config }, actor: Actor): Promise<Mailbox[]> =>
    (await mailboxesListed(db, actor, config)).map(({ user_id, ...row }) => ({
      ...row,
      canManage: manages(actor, { shared: row.shared, user_id }),
      lastError: decodeProblem(row.lastError),
      lastSyncAt: row.lastSyncAt?.toISOString() ?? null,
    })),
});
