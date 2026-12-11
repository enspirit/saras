// ListSenders — observation: the lines of the senders a member sees, those for every mailbox and those of the mailboxes they may use.
import type { SenderLine } from '../../../shared/rule.ts';
import { operation } from '../operation.ts';
import type { Actor } from '../world.ts';
import { managesLine } from './computations/senders.ts';
import { linesSeenBy } from './state/senders.ts';

export const listSenders = operation({
  name: 'ListSenders',
  call: async ({ db }, actor: Actor): Promise<SenderLine[]> => (await linesSeenBy(db, actor)).map((line) => ({ ...line, canManage: managesLine(actor, line) })),
});
