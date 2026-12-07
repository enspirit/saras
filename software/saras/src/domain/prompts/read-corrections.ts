// ReadCorrections — observation: every member's corrections on a prompt, the raw material to
// improve it: the last fifty.
import type { Correction } from '../../../shared/prompt.ts';
import { operation } from '../operation.ts';
import { promptOf } from '../state/prompts.ts';
import type { Actor } from '../world.ts';

export const readCorrections = operation({
  name: 'ReadCorrections',
  call: async ({ db }, { organization }: Actor, promptId: unknown): Promise<Correction[]> => {
    const prompt = await promptOf(db, organization.id, promptId);
    const corrections = await db.query<Omit<Correction, 'at'> & { at: Date }>(
      `SELECT r.change_reason AS reason, u.email AS "user", u.name AS "userName", r.sent_at AS at
       FROM replies r JOIN users u ON u.id = r.user_id
       WHERE r.prompt_id = $1 AND r.was_edited AND r.change_reason != '' ORDER BY r.id DESC LIMIT 50`,
      [prompt.id],
    );
    return corrections.map((correction) => ({ ...correction, at: correction.at.toISOString() }));
  },
});
