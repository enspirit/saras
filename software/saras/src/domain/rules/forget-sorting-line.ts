// ForgetSortingLine — who manages a sorting line takes it away. What it gave stays given. A case of an effect in the mailbox taken
// away, every thread of the organisation is to tell its mailbox what the cases left want (decision 0100).
import { operation } from '../operation.ts';
import { accepted } from '../refusal.ts';
import type { Actor } from '../world.ts';
import { mayManageLine } from './computations/sorting-lines.ts';
import { tellAll } from '../emails/state/told.ts';
import { forgetLine, lineFor } from './state/sorting-lines.ts';

export const forgetSortingLine = operation({
  name: 'ForgetSortingLine',
  call: async ({ db }, actor: Actor, lineId: number): Promise<void> => {
    const line = await lineFor(db, actor, lineId);
    accepted(mayManageLine(actor, line));
    await forgetLine(db, line.id);
    if (line.on === 'in') await tellAll(db, actor.organization.id);
  },
});
