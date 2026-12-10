// DeliverReply — the software hands one reply that is leaving to the mailbox (hand-over.ts),
// whatever the time: what DeliverDueReplies does of each reply whose time is up, asked for one.
// Nothing of the reply is told: whether it left, and the code of what kept it, which the draft
// it is again tells its members (decision 0060).
import type { MessageCode } from '../../tooling/messages.ts';
import { operation } from '../operation.ts';
import { handOver } from './hand-over.ts';

export const deliverReply = operation({
  name: 'DeliverReply',
  transactionPolicy: 'within_call',
  call: async (world, emailId: unknown): Promise<{ left: boolean; problem: MessageCode | null }> => {
    const handed = await handOver(world, emailId, () => undefined);
    return { left: handed.left, problem: handed.left ? null : handed.problem };
  },
});
