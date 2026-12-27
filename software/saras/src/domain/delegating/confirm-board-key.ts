// ConfirmBoardKey — a member has a key of theirs open its board as it filters now: one whose board changed opens nothing until they do,
// so that who changes a board does not change, without knowing, what an agent reads.
import type { BoardKey } from '../../../shared/board-key.ts';
import { boardFor } from '../boards/state/boards.ts';
import { operation } from '../operation.ts';
import type { Actor } from '../world.ts';
import { confirmKey, keyFor } from './state/board-keys.ts';

export const confirmBoardKey = operation({
  name: 'ConfirmBoardKey',
  call: async ({ db }, actor: Actor, id: number): Promise<BoardKey> => {
    const key = await keyFor(db, actor, id);
    await confirmKey(db, key.id, await boardFor(db, actor, key.board));
    return keyFor(db, actor, id);
  },
});
