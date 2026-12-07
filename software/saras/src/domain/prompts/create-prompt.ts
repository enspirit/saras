// CreatePrompt — an administrator adds a way of replying to the organisation's.
// AddReadyMadePrompt is this operation, called with the content of a template.
//
//   DomPre   (none: a prompt may always be added)
//   DomPost  the organisation has one more prompt, with this name, description and instructions
//   ReqPre   the member is an administrator
//            the prompt has a name and instructions
import { isAdministrator } from '../access/computations/access.ts';
import { promptContent } from './computations/prompts.ts';
import { operation } from '../operation.ts';
import { accepted } from '../refusal.ts';
import { addPrompt } from './state/prompts.ts';
import type { Actor } from '../world.ts';

export const createPrompt = operation({
  name: 'CreatePrompt',
  call: async ({ db }, actor: Actor, given: { name?: unknown; description?: unknown; systemPrompt?: unknown; affinity?: unknown }): Promise<{ id: number }> => {
    accepted(isAdministrator(actor));
    const content = accepted(promptContent(given));
    return { id: await addPrompt(db, actor.organization.id, actor.member.id, content) };
  },
});
