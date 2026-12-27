// CreateBoardKey — a member makes a key to a board they see, for an AI agent of theirs: until its last day, the agent reads the
// conversations of that board and proposes replies, and sets the attributes named, if any. What opens is told once, here.
import type { BoardKeyGiven, NewBoardKey } from '../../../shared/board-key.ts';
import { randomToken } from '../../tooling/crypto.ts';
import { attributesOf } from '../attributes/state/attributes.ts';
import { boardFor } from '../boards/state/boards.ts';
import { operation } from '../operation.ts';
import { accepted } from '../refusal.ts';
import type { Actor } from '../world.ts';
import { keysAllowed, maySet } from './computations/board-keys.ts';
import { addKey, keyFor } from './state/board-keys.ts';

/** What a secret begins with: whoever finds one, a scanner of secrets too, sees what it is. */
const PREFIX = 'saras_key_';

export const createBoardKey = operation({
  name: 'CreateBoardKey',
  call: async ({ db }, actor: Actor, given: BoardKeyGiven): Promise<NewBoardKey> => {
    accepted(keysAllowed(actor.organization));
    const board = await boardFor(db, actor, given.board);
    const attributes = accepted(maySet(given.attributes, await attributesOf(db, actor.organization)));
    const secret = PREFIX + randomToken();
    const id = await addKey(db, actor, board, { ...given, attributes }, secret);
    return { key: await keyFor(db, actor, id), secret };
  },
});
