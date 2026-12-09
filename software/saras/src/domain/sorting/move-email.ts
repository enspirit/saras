// MoveEmail — a member moves the thread of an email to a step of the workflow, any step, from any step: the one way a thread
// changes where it stands, with BulkMoveEmail and "Send and mark as…" (SendReply).
import { operation } from '../operation.ts';
import type { Actor } from '../world.ts';
import { correctSorting } from './correct-sorting.ts';
import type { EmailStatus } from '../model/email.ts';

export const moveEmail = operation({
  name: 'MoveEmail',
  call: (world, actor: Actor, emailId: unknown, status: unknown): Promise<void> => correctSorting(world, actor, emailId, status as EmailStatus),
});
