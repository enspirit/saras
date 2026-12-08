// SendReply — a member sends their reply from the mailbox the email arrived in.
import { operation } from '../operation.ts';
import type { Actor } from '../world.ts';
import { handOver } from './hand-over.ts';
import type { ReplyRequest } from './hand-over.ts';

export const sendReply = operation({
  name: 'SendReply',
  transactionPolicy: 'within_call',
  call: (world, actor: Actor, request: ReplyRequest): Promise<{ wasEdited: boolean }> => handOver(world, actor, request, 'sent'),
});
