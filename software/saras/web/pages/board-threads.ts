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
import { filterSaidBy, isFiltered } from './process-filter.ts';

/** A board as it is now, and the most recent threads it shows, as searched. `counts`: how many it shows in each step, where it reads them a step at a time. */
export interface BoardRead {
  board: BoardOnScreen;
  threads: ThreadSummary[];
  counts?: Counts;
  /** When the server said it. */
  readAt: number;
}

/** How long a board read answers for the thread a card of it opens, in milliseconds: after that it is read again, as a kanban left alone is. */
const HANDED_FOR = 60_000;

/** A board as its address names it: where it comes from, what is searched in it, and the filter the address says. */
const keyOf = (origin: BoardOrigin, search: string, filter: string): string => JSON.stringify([origin, search, filter]);

/** The board on screen, handed to the page its card opens. */
let handed: { key: string; read: BoardRead } | null = null;

/**
 * A card is opened: the address becomes that of its thread, and the board it is on is handed over to the page that shows it, which is the same board,
 * as searched, with that thread open. That page does not ask the server for what is on screen. Nothing is handed over by the card of the thread
 * already open: no page follows, and what is handed is for the next one.
 */
export function openFrom(read: BoardRead, href: string, search = ''): void {
  if (location.hash === href) return;
  handed = { key: keyOf(read.board.definition.origin, search, filterSaidBy(read.board.definition).filter ?? '{}'), read };
  location.hash = href;
}

/** The board handed over to the page being shown, when it is this one and was read a moment ago. Handed once: the page shown again reads it. */
export function boardHandedOver(origin: BoardOrigin, search: string, filter: BoardFilter): BoardRead | null {
  const mine = handed;
  handed = null;
  return mine && mine.key === keyOf(origin, search, JSON.stringify(filter)) && Date.now() - mine.read.readAt < HANDED_FOR ? mine.read : null;
}

/** The process, as filtered: a step at a time. What the menu says of each step is what stands in it, unfiltered. */
async function readProcessOnScreen(filter: BoardFilter): Promise<BoardRead> {
  const { threads, counts } = await readProcess(filter);
  if (!isFiltered(filter)) session.counts = counts;
  return { board: boardOfEveryStep(counts, false, filter), threads, counts, readAt: Date.now() };
}

/** Reads the board a definition comes from, as searched; the process, unsearched, as filtered. The counts of the steps, told with the threads of one, are remembered for the menu. */
export async function readBoardOnScreen(origin: BoardOrigin, search = '', filter: BoardFilter = {}): Promise<BoardRead> {
  if ('board' in origin) {
    const { board, threads } = await readBoard(origin.board, search);
    return { board: boardKept(board), threads, readAt: Date.now() };
  }
  if (origin.step === 'all' && !search) return readProcessOnScreen(filter);
  const { threads, counts } = await readThreads(origin.step, search);
  session.counts = counts;
  return { board: origin.step === 'all' ? boardOfEveryStep(counts, true) : boardOfStep(stepOf(origin.step), counts[origin.step]), threads, readAt: Date.now() };
}
