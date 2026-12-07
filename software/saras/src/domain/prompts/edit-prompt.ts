// EditPrompt — an administrator changes the name, the description, the instructions of a prompt,
// or the emails it suits.
//
//   DomPre   a prompt of the organisation
//   DomPost  the prompt has this name, description and instructions, and suits the emails with these values
//   ReqPre   the member is an administrator
//            the prompt has a name and instructions
//            the prompt is one of the organisation's
import { isAdministrator } from '../access/computations/access.ts';
import { promptContent } from './computations/prompts.ts';
import { operation } from '../operation.ts';
import { accepted } from '../refusal.ts';
import { changePrompt, promptOf } from './state/prompts.ts';
import type { Actor } from '../world.ts';

export const editPrompt = operation({
  name: 'EditPrompt',
  call: async ({ db }, actor: Actor, promptId: unknown, given: { name?: unknown; description?: unknown; systemPrompt?: unknown; affinity?: unknown }): Promise<void> => {
    accepted(isAdministrator(actor));
    const content = accepted(promptContent(given));
    const prompt = await promptOf(db, actor.organization.id, promptId);
    await changePrompt(db, prompt.id, content);
  },
});
