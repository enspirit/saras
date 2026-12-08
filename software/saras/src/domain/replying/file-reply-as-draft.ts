// FileReplyAsDraft — a member files their reply in the Drafts folder of the mailbox, to
// finish and send it from their mail client.
import { operation } from '../operation.ts';
import type { Actor } from '../world.ts';
import { handOver } from './hand-over.ts';
import type { ReplyRequest } from './hand-over.ts';

export const fileReplyAsDraft = operation({
  name: 'FileReplyAsDraft',
  transactionPolicy: 'within_call',
  call: (world, actor: Actor, request: ReplyRequest): Promise<{ wasEdited: boolean }> => handOver(world, actor, request, 'draft'),
});
