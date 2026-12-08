// BulkMoveEmail — a member says where the threads of several emails stand, at once: any step of the workflow.
import type { SelectionDone } from '../../../shared/email.ts';
import { selectionGiven } from '../emails/computations/selection.ts';
import { operation } from '../operation.ts';
import { Refusal, accepted } from '../refusal.ts';
import { sortSelectionByMember } from '../emails/state/selections.ts';
import { selectionConditions } from '../boards/state/views.ts';
import type { Actor } from '../world.ts';
import { isStep } from '../../../shared/workflow.ts';

export const bulkMoveEmail = operation({
  name: 'BulkMoveEmail',
  call: async ({ db }, actor: Actor, given: unknown, status: unknown): Promise<SelectionDone> => {
    if (!isStep(status)) throw new Refusal('invalid', 'emails.invalidStatus');
    const conditions = await selectionConditions(db, actor, accepted(selectionGiven(given)));
    return { changed: await sortSelectionByMember(db, actor, conditions, status) };
  },
});
