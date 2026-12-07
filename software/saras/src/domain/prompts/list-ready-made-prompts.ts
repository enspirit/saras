// ListReadyMadePrompts — observation: the ready-made prompts the organisation does not have yet,
// in the administrator's language.
import type { ReadyMadePrompt } from '../../../shared/prompt.ts';
import { operation } from '../operation.ts';
import { promptNamesOf } from '../state/prompts.ts';
import type { Actor } from '../world.ts';
import { defaultPrompts } from './ready-made-prompts.ts';

export const listReadyMadePrompts = operation({
  name: 'ListReadyMadePrompts',
  call: async ({ db }, { member, organization }: Actor): Promise<ReadyMadePrompt[]> => {
    const taken = new Set(await promptNamesOf(db, organization.id));
    return defaultPrompts(member.language).filter((p) => !taken.has(p.name));
  },
});
