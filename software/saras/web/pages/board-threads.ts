// A board read from the server, with the threads it shows: one a member kept tells what it is now with its threads; one
// the workflow gives is asked by its step, and tells how many threads stand in each; the process is asked as filtered.

import type { BoardOrigin } from '../../shared/board-definition.ts';
import type { ThreadSummary } from '../../shared/email.ts';
import { stepOf } from '../../shared/workflow.ts';
import type { BoardFilter } from '../../shared/board.ts';
import { readBoard, readProcess } from '../api/boards.ts';
import { readThreads } from '../api/threads.ts';
import { session } from '../session.ts';
import { boardKept, boardOfEveryStep, boardOfStep } from './boards-on-screen.ts';
import type { BoardOnScreen, Counts } from './boards-on-screen.ts';
import { isFiltered } from './process-filter.ts';

/** A board as it is now, and the most recent threads it shows, as searched. `counts`: how many it shows in each step, where it reads them a step at a time. */
export interface BoardRead {
  board: BoardOnScreen;
  threads: ThreadSummary[];
  counts?: Counts;
}

/** The process, as filtered: a step at a time. What the menu says of each step is what stands in it, unfiltered. */
async function readProcessOnScreen(filter: BoardFilter): Promise<BoardRead> {
  const { threads, counts } = await readProcess(filter);
  if (!isFiltered(filter)) session.counts = counts;
  return { board: boardOfEveryStep(counts, false, filter), threads, counts };
}

/** Reads the board a definition comes from, as searched; the process, unsearched, as filtered. The counts of the steps, told with the threads of one, are remembered for the menu. */
export async function readBoardOnScreen(origin: BoardOrigin, search = '', filter: BoardFilter = {}): Promise<BoardRead> {
  if ('board' in origin) {
    const { board, threads } = await readBoard(origin.board, search);
    return { board: boardKept(board), threads };
  }
  if (origin.step === 'all' && !search) return readProcessOnScreen(filter);
  const { threads, counts } = await readThreads(origin.step, search);
  session.counts = counts;
  return { board: origin.step === 'all' ? boardOfEveryStep(counts, true) : boardOfStep(stepOf(origin.step), counts[origin.step]), threads };
}
