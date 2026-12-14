// A board read from the server, with the threads it shows: one a member kept tells what it is now with its threads; one
// the workflow gives is asked by its step, and tells how many threads stand in each; the process is asked as filtered.

import type { BoardOrigin } from '../../shared/board-definition.ts';
import type { ThreadSummary } from '../../shared/email.ts';
import { stepOf } from '../../shared/workflow.ts';
import type { BoardFilter } from '../../shared/board.ts';
import { readBoard, readProcess } from '../api/boards.ts';
import { readThreads } from '../api/threads.ts';
import { heldForNext } from '../ahead.ts';
import { refreshBoards, session } from '../session.ts';
import { boardKept, boardOfEveryStep, boardOfStep } from './boards-on-screen.ts';
import type { BoardOnScreen, Counts } from './boards-on-screen.ts';
import { filterSaidBy, isFiltered, turnOf } from './process-filter.ts';
import { changedSince } from './since.ts';

/** A board as it is now, and the most recent threads it shows, as searched. `counts`: how many it shows in each step, where it reads them a step at a time. */
export interface BoardRead {
  board: BoardOnScreen;
  threads: ThreadSummary[];
  counts?: Counts;
  /** Since the moment highlighted, how many changed in each step, where it reads them a step at a time. */
  changed?: Counts;
  /** When the server said it. */
  readAt: number;
}

/** How long a board read answers for the pages that show one of its threads, in milliseconds: after that it is read again, as a kanban left alone is. */
const HELD_FOR = 60_000;

/** A board as its address names it: where it comes from, what is searched in it, and the filter the address says. */
const keyOf = (origin: BoardOrigin, search: string, filter: string): string => JSON.stringify([origin, search, filter]);

/** The board on screen, held for the pages that show one of its threads; forgotten by any operation, and by a page asked to be shown again (../ahead.ts). */
const onScreen = heldForNext<{ key: string; read: BoardRead }>();

/** A board is on screen as its address names it: it is held for the page that follows. */
export const boardShown = (read: BoardRead, search: string): void => onScreen.set({ key: keyOf(read.board.definition.origin, search, filterSaidBy(read.board.definition, read.board.kept?.filter).filter ?? '{}'), read });

/**
 * A card is opened: the address becomes that of its thread, and the board it is on, as it is now, is held for the page that shows it,
 * which is the same board, as searched, with that thread open. That page does not ask the server for what is on screen.
 */
export function openFrom(read: BoardRead, href: string, search = ''): void {
  boardShown(read, search);
  location.hash = href;
}

/**
 * The board on screen, for the page being shown, when it is the same board with a thread open, read a moment ago: opening a thread, unfolding
 * an email, opening the reply area change the address, not the board. With no thread open the board is read: that is how a member sees it anew.
 */
export function boardOnScreen(origin: BoardOrigin, search: string, filter: BoardFilter, threadId: number | null): BoardRead | null {
  const held = onScreen.get();
  return threadId && held && held.key === keyOf(origin, search, JSON.stringify(filter)) && Date.now() - held.read.readAt < HELD_FOR ? held.read : null;
}

/** The process, as filtered: a step at a time. What the menu says of each step is what stands in it, unfiltered. */
async function readProcessOnScreen(filter: BoardFilter): Promise<BoardRead> {
  const { threads, counts, changed } = await readProcess(filter, changedSince());
  if (!isFiltered(filter)) [session.counts, session.changed] = [counts, changed];
  return { board: boardOfEveryStep(counts, false, filter), threads, counts, changed, readAt: Date.now() };
}

/**
 * A board a member kept: as a kanban, a step at a time as the process is, filtered as kept or as the member changed its filter on screen;
 * as a list, or searched, as the server tells it.
 */
async function readKeptOnScreen(id: number, search: string, filter: BoardFilter): Promise<BoardRead> {
  const known = session.boards.find((b) => b.id === id) ?? (await refreshBoards()).find((b) => b.id === id);
  if (!known || known.mode !== 'kanban' || search) {
    const { board, threads } = await readBoard(id, search);
    return { board: boardKept(board), threads, readAt: Date.now() };
  }
  const { threads, counts, changed } = await readProcess(isFiltered(filter) ? filter : known.filter, changedSince());
  return { board: boardKept(known, isFiltered(filter) ? filter : known.filter), threads, counts, changed, readAt: Date.now() };
}

/** Reads the board a definition comes from, as searched; the process, unsearched, as filtered; a step, or every step searched, of those whose turn it is. The counts of the steps, told with the threads of one, are remembered for the menu. */
export async function readBoardOnScreen(origin: BoardOrigin, search = '', filter: BoardFilter = {}): Promise<BoardRead> {
  if ('board' in origin) return readKeptOnScreen(origin.board, search, filter);
  if (origin.step === 'all' && !search) return readProcessOnScreen(filter);
  const turn = turnOf(filter);
  const { threads, counts, changed } = await readThreads(origin.step, search, turn, changedSince());
  [session.counts, session.changed] = [counts, changed];
  const board = origin.step === 'all' ? boardOfEveryStep(counts, true, turn) : boardOfStep(stepOf(origin.step), counts[origin.step], turn);
  return { board, threads, readAt: Date.now() };
}
