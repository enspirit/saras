// ReadCorrections — observation: every member's corrections on a prompt, the raw material to
// improve it: the last fifty.
import type { Correction } from '../../../shared/prompt.ts';
import { operation } from '../operation.ts';
import { correctionsOn, promptOf } from '../state/prompts.ts';
import type { Actor } from '../world.ts';

export const readCorrections = operation({
  name: 'ReadCorrections',
  call: async ({ db }, { organization }: Actor, promptId: unknown): Promise<Correction[]> => {
    const prompt = await promptOf(db, organization.id, promptId);
    const corrections = await correctionsOn(db, prompt.id);
    return corrections.map((correction) => ({ ...correction, at: correction.at.toISOString() }));
  },
});
