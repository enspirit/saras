// ChooseWorkflow — an administrator chooses the workflow the threads of the organisation are shown in:
// the words of its steps and of its moves. Where a thread stands does not change.
import { isAdministrator } from '../access/computations/access.ts';
import { workflowGiven } from './computations/settings.ts';
import { operation } from '../operation.ts';
import { accepted } from '../refusal.ts';
import { keepOfOrganization } from '../access/state/settings.ts';
import type { Actor } from '../world.ts';

export const chooseWorkflow = operation({
  name: 'ChooseWorkflow',
  call: async ({ db }, actor: Actor, value: unknown): Promise<void> => {
    accepted(isAdministrator(actor));
    const workflow = accepted(workflowGiven(value));
    await keepOfOrganization(db, actor.organization.id, 'workflow', workflow);
  },
});
