// ListBoardKeys — observation: the keys a member made, the most recent first, each with where it stands. Nothing of what opens is told.
import type { BoardKey } from '../../../shared/board-key.ts';
import { operation } from '../operation.ts';
import type { Actor } from '../world.ts';
import { keysOf } from './state/board-keys.ts';

export const listBoardKeys = operation({
  name: 'ListBoardKeys',
  call: ({ db }, actor: Actor): Promise<BoardKey[]> => keysOf(db, actor),
});
