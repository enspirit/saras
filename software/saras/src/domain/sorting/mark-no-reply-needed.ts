// MarkNoReplyNeeded — a member says that an email needs no reply.
import { operation } from '../operation.ts';
import type { Actor } from '../world.ts';
import { correctSorting } from './correct-sorting.ts';

export const markNoReplyNeeded = operation({
  name: 'MarkNoReplyNeeded',
  call: (world, actor: Actor, emailId: unknown): Promise<void> => correctSorting(world, actor, emailId, 'no_reply'),
});
