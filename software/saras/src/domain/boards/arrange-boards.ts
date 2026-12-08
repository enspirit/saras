// ArrangeBoards — a member puts the boards of their menu in the order they want.
import { boardsArranged } from './computations/boards.ts';
import { operation } from '../operation.ts';
import { boardsSeenBy, keepBoardOrder } from './state/boards.ts';
import type { Actor } from '../world.ts';

export const arrangeBoards = operation({
  name: 'ArrangeBoards',
  call: async ({ db }, actor: Actor, boardIds: number[]): Promise<void> => {
    const seen = await boardsSeenBy(db, actor);
    await keepBoardOrder(db, actor.member.id, boardsArranged(seen.map((board) => board.id), boardIds));
  },
});
