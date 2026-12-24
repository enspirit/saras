// A board read from the server, with the threads it shows: one a member kept tells what it is now with its threads; one
// the workflow gives is asked by its step, and tells how many threads stand in each; the process is asked as filtered.

import type { BoardOrigin } from '../../shared/board-definition.ts';
import type { ThreadSummary } from '../../shared/email.ts';
import { stepOf } from '../../shared/workflow.ts';
import type { StepKey } from '../../shared/workflow.ts';
import type { Board, BoardFilter } from '../../shared/board.ts';
import { readProcess } from '../api/boards.ts';
import { ApiError, problemText } from '../api.ts';
import { readThreads } from '../api/threads.ts';
import { heldForNext } from '../ahead.ts';
import { refreshBoards, session } from '../session.ts';
import { boardKept, boardOfEveryStep, boardOfStep, boardPart } from './boards-on-screen.ts';
import type { BoardOnScreen, Counts } from './boards-on-screen.ts';
import { withOpen } from './open-kept.ts';
import { filterSaidBy, isFiltered, sameFilter, saysMore, turnOf, withReading, withStep } from './process-filter.ts';
import { changedSince } from './since.ts';
import { processAsList, shownAs } from './process-shown.ts';
import { inOneList } from './in-one-list.ts';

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

/** The thread open, as a board of what is unread would hold it whether it is read or not; none when something else took it out of the board. */
async function openWhetherRead(origin: BoardOrigin, search: string, filter: BoardFilter, open: number | null): Promise<ThreadSummary | undefined> {
  const either = withReading(filter, '');
  const { threads } = await readProcess('step' in origin && origin.step !== 'all' ? withStep(either, origin.step) : either, changedSince(), search);
  return threads.find(({ id }) => id === open);
}

/**
 * The board read again once the thread open was moved, held for the page shown next, which is the same board: it does not ask the server
 * a second time for what was just read. A board of what is unread holds the thread open still, read since, unless it would not hold it unread
 * either (decision 0155). The boards of the menu are read with one a member kept, as when it is shown: its count changed.
 */
export async function boardAfterMove(origin: BoardOrigin, search: string, filter: BoardFilter, open: number | null): Promise<BoardRead> {
  const [read] = await Promise.all([readBoardOnScreen(origin, search, filter), 'board' in origin && refreshBoards()]);
  const kept = filter.unread && !read.threads.some(({ id }) => id === open) ? await openWhetherRead(origin, search, filter, open) : undefined;
  if (kept) read.threads = withOpen(read.threads, kept);
  boardShown(read, search);
  return read;
}

/** The process, as filtered: a step at a time. What the menu says of each step is what stands in it, unfiltered. */
async function readProcessOnScreen(filter: BoardFilter): Promise<BoardRead> {
  const { threads, counts, changed, drafts, steps } = await readProcess(filter, changedSince());
  if (steps) [session.counts, session.changed] = [steps.counts, steps.changed];
  return { board: { ...boardOfEveryStep(counts, 'kanban', filter), drafts }, threads, counts, changed, readAt: Date.now() };
}

/** A step a member sees as a kanban: the process, filtered on that step too, whose other columns fold. */
async function readStepAsKanban(step: StepKey, filter: BoardFilter): Promise<BoardRead> {
  const { threads, counts, changed, drafts, steps } = await readProcess(withStep(filter, step), changedSince());
  if (steps) [session.counts, session.changed] = [steps.counts, steps.changed];
  return { board: { ...boardOfStep(stepOf(step), counts[step], filter, 'kanban'), drafts }, threads, counts, changed, readAt: Date.now() };
}

/** How many threads the process counts, all steps together. */
const total = (counts: Counts): number => Object.values(counts).reduce((sum, n) => sum + (n ?? 0), 0);

/** A board a member kept, or the sub-board of it of a value, as the menu knows them: one of a value the board no longer splits by is a list of no thread's. */
const keptOf = (board: Board, part?: string): BoardOnScreen =>
  part === undefined ? boardKept(board) : boardPart(board, board.parts?.find(({ value }) => value === part) ?? { value: part });

/**
 * A board a member kept, as the process tells it, filtered as kept or as the member changed its filter on screen, and since the moment
 * highlighted: unsearched as a kanban, a step at a time; as a list, in one list. One the server does not tell them of is not found.
 */
async function readKeptOnScreen({ board: id, part }: { board: number; part?: string }, search: string, filter: BoardFilter): Promise<BoardRead> {
  const known = session.boards.find((b) => b.id === id) ?? (await refreshBoards()).find((b) => b.id === id);
  if (!known) throw new ApiError(problemText({ code: 'boards.notFound', params: {}, message: '' }), 404, 'boards.notFound');
  const kept = keptOf(known, part);
  const mode = shownAs(kept.definition.origin, kept.definition.mode);
  const kanban = mode === 'kanban' && !search;
  const shown = isFiltered(filter) ? filter : kept.definition.filter;
  const { threads, counts, changed, drafts, steps } = await readProcess(shown, changedSince(), search);
  if (steps) [session.counts, session.changed] = [steps.counts, steps.changed];
  const board = { ...kept, definition: { ...kept.definition, filter: shown, mode: kanban ? mode : ('list' as const) }, count: total(counts), drafts };
  return kanban ? { board, threads, counts, changed, readAt: Date.now() } : { board, threads: inOneList(threads, counts), readAt: Date.now() };
}

/** A list filtered on more than whose turn it is: a step, or every step searched, as the process tells it, with what the menu says of each step. */
async function readFilteredOnScreen(step: StepKey | 'all', search: string, filter: BoardFilter): Promise<BoardRead> {
  const asked = step === 'all' ? filter : withStep(filter, step);
  const { threads, counts, drafts, steps } = await readProcess(asked, changedSince(), search);
  if (steps) [session.counts, session.changed] = [steps.counts, steps.changed];
  const board = step === 'all' ? boardOfEveryStep(counts, search ? 'searched' : 'list', filter) : boardOfStep(stepOf(step), counts[step], filter);
  return { board: { ...board, drafts }, threads: inOneList(threads, counts), readAt: Date.now() };
}

/** Reads the board a definition comes from, as searched; the process, unsearched, as filtered, a step at a time unless the member sees it as a list; a step, or every step searched, as filtered. The counts of the steps, told with the threads of one, are remembered for the menu. */
export async function readBoardOnScreen(origin: BoardOrigin, search = '', filter: BoardFilter = {}): Promise<BoardRead> {
  if ('board' in origin) return readKeptOnScreen(origin, search, filter);
  if (origin.step === 'all' && !search && !processAsList()) return readProcessOnScreen(filter);
  if (origin.step !== 'all' && !search && shownAs(origin, 'list') === 'kanban') return readStepAsKanban(origin.step, filter);
  // Every step in one list says where a thread stands by its filter, not by its address: that, too, is more than whose turn it is.
  if (origin.step === 'all' ? !sameFilter(filter, turnOf(filter)) : saysMore(filter)) return readFilteredOnScreen(origin.step, search, filter);
  const turn = turnOf(filter);
  const { threads, counts, changed, drafts } = await readThreads(origin.step, search, turn, changedSince());
  [session.counts, session.changed] = [counts, changed];
  const board = origin.step === 'all' ? boardOfEveryStep(counts, search ? 'searched' : 'list', turn) : boardOfStep(stepOf(origin.step), counts[origin.step], turn);
  return { board: { ...board, drafts }, threads, readAt: Date.now() };
}
