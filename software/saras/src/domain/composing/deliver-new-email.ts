// DeliverNewEmail — the software hands one new email that is leaving to the mailbox (hand-over.ts),
// whatever the time: what DeliverDueNewEmails does of each whose time is up, asked for one. Nothing
// of the email is told: whether it left, and the code of what kept it, which the draft it is again
// tells its writer (decisions 0060, 0072).
import type { MessageCode } from '../../tooling/messages.ts';
import { operation } from '../operation.ts';
import { Refusal } from '../refusal.ts';
import { handOver } from './hand-over.ts';

export const deliverNewEmail = operation({
  name: 'DeliverNewEmail',
  transactionPolicy: 'within_call',
  call: async (world, id: unknown): Promise<{ left: boolean; problem: MessageCode | null }> => {
    const handed = await handOver(world, id, (kept) => {
      if (!kept) throw new Refusal('notFound', 'newEmail.notFound');
    });
    return { left: handed.left, problem: handed.left ? null : handed.problem };
  },
});
