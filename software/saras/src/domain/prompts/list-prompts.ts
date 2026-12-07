// ListPrompts — observation: the prompts of an organisation, as each kind of member sees them.
import type { Prompt } from '../../../shared/prompt.ts';
import { operation } from '../operation.ts';
import { promptsAsAdministratorsSeeThem, promptsAsMembersSeeThem } from '../state/prompts.ts';
import type { Actor } from '../world.ts';

export const listPrompts = operation({
  name: 'ListPrompts',
  call: async ({ db }, { membership, organization }: Actor): Promise<Prompt[]> => {
    const kept = await (membership.role === 'admin' ? promptsAsAdministratorsSeeThem(db, organization.id) : promptsAsMembersSeeThem(db, organization.id));
    return kept.map(({ affinity_json, ...prompt }) => ({ ...prompt, affinity: JSON.parse(affinity_json) }));
  },
});
