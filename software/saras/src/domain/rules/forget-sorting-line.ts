// ForgetSortingLine — who manages a sorting line takes it away. What it gave stays given.
import { operation } from '../operation.ts';
import { accepted } from '../refusal.ts';
import type { Actor } from '../world.ts';
import { mayManageLine } from './computations/sorting-lines.ts';
import { forgetLine, lineFor } from './state/sorting-lines.ts';

export const forgetSortingLine = operation({
  name: 'ForgetSortingLine',
  call: async ({ db }, actor: Actor, lineId: number): Promise<void> => {
    const line = await lineFor(db, actor, lineId);
    accepted(mayManageLine(actor, line));
    await forgetLine(db, line.id);
  },
});
