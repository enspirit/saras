// RevokeBoardKey — a member takes back a key they made: it opens nothing from now on, and nothing is kept of it. What its agent
// proposed stays. Allowed or not by the organisation, a key is taken back.
import { operation } from '../operation.ts';
import type { Actor } from '../world.ts';
import { forgetKey, keyFor } from './state/board-keys.ts';

export const revokeBoardKey = operation({
  name: 'RevokeBoardKey',
  call: async ({ db }, actor: Actor, id: number): Promise<void> => {
    const key = await keyFor(db, actor, id);
    await forgetKey(db, key.id);
  },
});
