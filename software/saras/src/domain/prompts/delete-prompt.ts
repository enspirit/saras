// DeletePrompt — an administrator removes a prompt from the organisation's.
import { isAdministrator } from '../access/computations/access.ts';
import { operation } from '../operation.ts';
import { accepted } from '../refusal.ts';
import { forgetPrompt, promptOf } from './state/prompts.ts';
import type { Actor } from '../world.ts';

export const deletePrompt = operation({
  name: 'DeletePrompt',
  call: async ({ db }, actor: Actor, promptId: unknown): Promise<void> => {
    accepted(isAdministrator(actor));
    const prompt = await promptOf(db, actor.organization.id, promptId);
    await forgetPrompt(db, prompt.id);
  },
});
