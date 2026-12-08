// BulkMoveEmail — a member says where several emails stand, at once: no reply
// needed, ignored, or to handle again.
import type { SelectionDone } from '../../../shared/email.ts';
import { selectionGiven } from '../emails/computations/selection.ts';
import { operation } from '../operation.ts';
import { Refusal, accepted } from '../refusal.ts';
import { sortSelectionByMember } from '../emails/state/selections.ts';
import { selectionConditions } from '../boards/state/views.ts';
import type { Actor } from '../world.ts';
import { STEPS } from '../../../shared/workflow.ts';

const CORRECTIONS = STEPS.map((step) => step.key);

export const bulkMoveEmail = operation({
  name: 'BulkMoveEmail',
  call: async ({ db }, actor: Actor, given: unknown, status: unknown): Promise<SelectionDone> => {
    if (!CORRECTIONS.includes(String(status))) throw new Refusal('invalid', 'emails.invalidStatus');
    const conditions = await selectionConditions(db, actor, accepted(selectionGiven(given)));
    return { changed: await sortSelectionByMember(db, actor, conditions, String(status)) };
  },
});
