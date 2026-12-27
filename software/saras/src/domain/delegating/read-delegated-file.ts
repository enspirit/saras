// ReadDelegatedFile — observation: a file attached to an email of a conversation of the board, read again from its mailbox, as a member
// opens one: saras keeps nothing of it.
import { attachedFile } from '../emails/attached-file.ts';
import { emailFor } from '../emails/state/emails.ts';
import type { AttachedFile } from '../model/mailbox.ts';
import { operation } from '../operation.ts';
import type { Delegate } from './state/board-keys.ts';
import { conversationWithin } from './within-board.ts';

export const readDelegatedFile = operation({
  name: 'ReadDelegatedFile',
  transactionPolicy: 'within_call',
  call: async (world, delegate: Delegate, emailId: number, index: number): Promise<AttachedFile> => {
    await world.db.transaction(async (tx) => conversationWithin(tx, delegate, (await emailFor(tx, delegate.actor, emailId)).thread_ref));
    return attachedFile(world, delegate.actor, emailId, index);
  },
});
