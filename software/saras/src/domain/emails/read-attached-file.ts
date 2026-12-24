// ReadAttachedFile — observation: a file attached to an email, read again from the mailbox it is in: saras keeps
// its description only, and nothing of what it reads here.
import type { AttachedFile } from '../model/mailbox.ts';
import { operation } from '../operation.ts';
import type { Actor } from '../world.ts';
import { attachedFile } from './attached-file.ts';

export const readAttachedFile = operation({
  name: 'ReadAttachedFile',
  transactionPolicy: 'within_call',
  call: (world, actor: Actor, emailId: unknown, index: unknown): Promise<AttachedFile> => attachedFile(world, actor, emailId, index),
});
