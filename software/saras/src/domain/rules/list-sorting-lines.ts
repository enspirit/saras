// ListSortingLines — observation: the sorting lines a member sees, those for every mailbox and those of the mailboxes they may use, in the order they speak.
import type { SortingLine } from '../../../shared/rule.ts';
import { operation } from '../operation.ts';
import type { Actor } from '../world.ts';
import { inOrder } from './computations/precedence.ts';
import { managesLine } from './computations/sorting-lines.ts';
import { linesSeenBy } from './state/sorting-lines.ts';

export const listSortingLines = operation({
  name: 'ListSortingLines',
  call: async ({ db }, actor: Actor): Promise<SortingLine[]> => inOrder(await linesSeenBy(db, actor)).map((line) => ({ ...line, canManage: managesLine(actor, line) })),
});
