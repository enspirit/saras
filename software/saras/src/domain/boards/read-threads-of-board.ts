// ReadThreadsOfBoard — observation: a board, with the 200 most recent threads it shows this member,
// as searched: those holding an email its filter keeps, of mailboxes they may use.
import type { ThreadsOfBoard } from '../../../shared/board.ts';
import { operation } from '../operation.ts';
import { boardFor } from './state/boards.ts';
import type { Actor } from '../world.ts';
import { boardSeenBy } from './board-seen-by.ts';
import { threadsOfView } from './state/views.ts';

export const readThreadsOfBoard = operation({
  name: 'ReadThreadsOfBoard',
  call: async ({ db }, actor: Actor, boardId: number, search: string = ''): Promise<ThreadsOfBoard> => {
    const board = await boardSeenBy(db, actor, await boardFor(db, actor, boardId));
    return { board, threads: await threadsOfView(db, actor, { board: board.id, search }) };
  },
});
