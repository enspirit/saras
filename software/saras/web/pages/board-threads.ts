// A board read from the server, with the threads it shows: one a member kept tells what it is now with its threads; one
// the workflow gives is asked by its step, and tells how many threads stand in each.

import type { BoardOrigin } from '../../shared/board-definition.ts';
import type { ThreadSummary } from '../../shared/email.ts';
import { stepOf } from '../../shared/workflow.ts';
import { readBoard } from '../api/boards.ts';
import { readThreads } from '../api/threads.ts';
import { session } from '../session.ts';
import { boardKept, boardOfEveryStep, boardOfStep } from './boards-on-screen.ts';
import type { BoardOnScreen } from './boards-on-screen.ts';

/** A board as it is now, and the most recent threads it shows, as searched. */
export interface BoardRead {
  board: BoardOnScreen;
  threads: ThreadSummary[];
}

/** Reads the board a definition comes from, as searched. The counts of the steps, told with the threads of one, are remembered for the menu. */
export async function readBoardOnScreen(origin: BoardOrigin, search = ''): Promise<BoardRead> {
  if ('board' in origin) {
    const { board, threads } = await readBoard(origin.board, search);
    return { board: boardKept(board), threads };
  }
  const { threads, counts } = await readThreads(origin.step, search);
  session.counts = counts;
  return { board: origin.step === 'all' ? boardOfEveryStep(counts, Boolean(search)) : boardOfStep(stepOf(origin.step), counts[origin.step]), threads };
}
