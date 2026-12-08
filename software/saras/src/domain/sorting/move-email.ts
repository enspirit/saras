// MoveEmail — a member moves an email to a step of the workflow, any step: the moves the interface names have operations of their own
// (MarkNoReplyNeeded, IgnoreEmail, MoveBackToHandle, MoveBackToSort); this one is the rest, Replied among them.
import { operation } from '../operation.ts';
import type { Actor } from '../world.ts';
import { correctSorting } from './correct-sorting.ts';
import type { EmailStatus } from '../model/email.ts';

export const moveEmail = operation({
  name: 'MoveEmail',
  call: (world, actor: Actor, emailId: unknown, status: unknown): Promise<void> => correctSorting(world, actor, emailId, status as EmailStatus),
});
