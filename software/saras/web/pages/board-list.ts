// A board shown as a list: its threads, searched as one types, with the one being read beside them. What its definition
// says decides the rest: whether its threads are ticked to act on several at once, what its cards show, and whether a
// reply is written from it.

import type { ThreadSummary, View } from '../../shared/email.ts';
import type { Mailbox } from '../../shared/mailbox.ts';
import type { Prompt } from '../../shared/prompt.ts';
import { t } from '../i18n.ts';
import type { Open } from './board-addresses.ts';
import { boardMenu, emptyList, fetchButton, searchField, searchScope } from './board-parts.ts';
import { filterButton } from './process-filters.ts';
import { PROCESS_STARTS, shownAs, shownToggle } from './process-shown.ts';
import { boardAfterMove, openFrom, readBoardOnScreen } from './board-threads.ts';
import { withWriting } from './last-word.ts';
import { keepsOpen } from './open-kept.ts';
import { isFiltered, sameFilter, withoutStep } from './process-filter.ts';
import { onlyChanged, sinceControl } from './since.ts';
import { onComingBack } from './coming-back.ts';
import type { BoardRead } from './board-threads.ts';
import { amongOn, hrefOf, readingFrom, viewOf } from './boards-on-screen.ts';
import type { BoardOnScreen } from './boards-on-screen.ts';
import { selectionActions, selectedLabel, selectionBar, selectAllOffer } from './email-selection.ts';
import { anyTicked, ticksShown, toggle } from './ticks.ts';
import type { Listed } from './ticks.ts';
import { newEmailOn } from './new-email.ts';
import { newEmailsOn } from './new-emails-on-board.ts';
import { entryOfThread } from './thread-entry.ts';
import { threadDetail } from './thread-reading.ts';
import { showAt, threadComing } from './thread-shown.ts';
import type { After } from './thread-reading.ts';
import { showPage, showPageAsRead } from '../navigation.ts';
import { shell } from './shell.ts';
import type { Child } from '../ui/dom.ts';
import { Slot } from '../ui/atoms/slot.ts';
import { ThreadCard, TickableThreadCard, cardLeaving } from '../ui/molecules/thread-card.ts';
import type { ThreadCardEntry } from '../ui/molecules/thread-card.ts';
import { EmptyState } from '../ui/molecules/empty-state.ts';
import { Actions } from '../ui/molecules/form.ts';
import { MailboxView } from '../ui/organisms/mailbox.ts';
import { readingArriving, readingLeaving } from '../ui/organisms/reading.ts';

/** A board on screen as a list. */
interface ListShown {
  board: BoardOnScreen;
  /** The board as the server names it, and what is searched in it: that changes as one types. */
  view: View;
  /** Its lines: the threads of the board, as searched. */
  threads: ThreadSummary[];
  /** When the server said them. */
  readAt: number;
  /** The thread open beside the list, when one is. */
  selectedId: number | null;
  /** The lines on screen, by their thread. */
  cards: Map<number, HTMLElement>;
  /** The new emails the member writes that the board shows, a line each above its threads, while it is not searched. */
  writing: HTMLElement[];
}

const searchOf = (shown: ListShown): string => shown.view.search ?? '';

/** One thread of the list, as its card says it: the one open beside it marked, and the words searched. */
const entryOf = (e: ThreadSummary, shown: ListShown, mailboxes: Mailbox[]): ThreadCardEntry => ({
  ...entryOfThread(e, amongOn(shown.board, mailboxes)),
  current: e.id === shown.selectedId,
  onClick: () => openFrom(shown, hrefOf(shown.board, searchOf(shown), e.id), searchOf(shown)),
  // The thread open is read already: nothing is asked ahead for the card the pointer is left on.
  onComing: e.id === shown.selectedId ? undefined : () => threadComing(e.id, e.emailId),
  marks: searchOf(shown).split(/\s+/).filter(Boolean),
});

/**
 * How many threads ticking every one would tick: those the board counts; any matching, while searched. A list filtered on screen
 * is read as filtered, and one showing only what changed leaves the rest out, which a selection does not say: only those shown can then be ticked.
 */
function totalOf({ board, view, threads }: ListShown): number | null {
  const { origin, filter } = board.definition;
  const filtered = 'board' in origin ? !sameFilter(board.kept?.filter, filter) : isFiltered(origin.step === 'all' ? filter : withoutStep(filter));
  return filtered || onlyChanged() ? threads.length : view.search ? null : board.count;
}

/** The list's places that change without the rest: what is ticked, the threads, and the reading pane while none is open. The menu says how many a step holds: the title says none. */
const slots = () => ({ scope: Slot(), bar: Slot(), items: Slot(), idle: Slot() });

/** Shows the threads, what is ticked, and the reading pane while none is open, as they now are. A thread is ticked by the latest email it received: a selection names emails. */
function redraw(shown: ListShown, places: ReturnType<typeof slots>, mailboxes: Mailbox[]): void {
  const { board, board: { definition: { behavior: { bulk } } }, view, threads } = shown;
  const listed: Listed = { view, ids: threads.map((e) => e.emailId), total: totalOf(shown), redraw: () => redraw(shown, places, mailboxes) };
  const own = ticksShown(listed);
  const tick = (e: ThreadSummary, index: number) => ({ checked: own.all || own.ids.has(e.emailId), label: t('mailbox.selection.tick'), shown: anyTicked(view), onToggle: (range: boolean) => toggle(listed, index, range) });
  const card = (e: ThreadSummary, index: number) => (bulk ? TickableThreadCard(entryOf(e, shown, mailboxes), tick(e, index)) : ThreadCard(entryOf(e, shown, mailboxes)));
  const line = (e: ThreadSummary, index: number) => shown.cards.set(e.id, card(e, index)).get(e.id)!;
  places.scope.show(searchScope({ view, title: board.title }));
  places.bar.show(bulk ? selectionBar(listed) : null);
  const writing = view.search ? [] : shown.writing;
  places.items.show(threads.length + writing.length ? [...writing, ...threads.map(line)] : emptyList({ ...board, view }, mailboxes));
  places.idle.show(bulk && anyTicked(view)
    ? EmptyState(t('mailbox.selection.pane'), { icon: 'check', title: selectedLabel(listed), action: [Actions(selectionActions(listed)), selectAllOffer(listed)] })
    : idlePane(shown));
}

/** The reading pane while no thread is open or ticked: how many there are and to open one; further down, what the board is for. */
function idlePane({ threads, board: { about, icon, title } }: ListShown): Child {
  const question = t('mailbox.whatIs', { name: title });
  if (!threads.length) return about ? EmptyState(about, { title: question }) : null;
  return EmptyState(t('mailbox.select'), { icon, title: t('mailbox.count', { count: threads.length }), about: about ? { title: question, text: about } : undefined });
}

/** The threads a list shows of those read: only those that changed, when that is what is highlighted. */
const shownOf = (threads: ThreadSummary[]): ThreadSummary[] => (onlyChanged() ? threads.filter((e) => e.changes) : threads);

/** The last search asked: an answer to an earlier one, come late, is dropped. */
let asked = 0;

/** The threads of the board, as searched, read again by `reader`: unless a later reading was asked since, or this one failed and may. */
async function reread(shown: ListShown, search: string, mayFail = false, reader: typeof boardAfterMove = readBoardOnScreen): Promise<ThreadSummary[] | null> {
  const mine = (asked += 1);
  const reading = reader(shown.board.definition.origin, search, shown.board.definition.filter, shown.selectedId);
  const read = await (mayFail ? reading.catch(() => null) : reading);
  return read && mine === asked ? shownOf(read.threads) : null;
}

/** Whether a board is a kanban once nothing is searched in it: as the member chose to see it, else one kept as such, or the process. */
const kanbanUnsearched = ({ definition: { origin }, kept }: BoardOnScreen): boolean =>
  shownAs(origin, 'board' in origin ? (kept?.mode ?? 'list') : origin.step === 'all' ? PROCESS_STARTS : 'list') === 'kanban';

/** The list as searched now: its address changes without the page being shown again, and its threads are read again. A kanban searched no more is a kanban again. */
async function searched(shown: ListShown, text: string, redrawn: () => void): Promise<void> {
  if (!text && kanbanUnsearched(shown.board)) return void (location.hash = hrefOf(shown.board));
  history.replaceState(null, '', hrefOf(shown.board, text));
  const threads = await reread(shown, text);
  if (!threads) return;
  Object.assign(shown, { view: { ...shown.view, search: text }, threads, readAt: Date.now() });
  redrawn();
}

/** The address of the thread after the one open, in the list as it is shown now; of the list alone, when the one open is its last. */
function nextIn(shown: ListShown): string {
  const next = shown.threads[shown.threads.findIndex((e) => e.id === shown.selectedId) + 1];
  return hrefOf(shown.board, searchOf(shown), next?.id);
}

/** The threads of the list read again, for what their cards say, the thread open and its reply area staying as they are. */
async function relisted(shown: ListShown, redrawn: () => void): Promise<void> {
  const threads = await reread(shown, searchOf(shown), true);
  if (!threads) return;
  Object.assign(shown, { threads: keepsOpen(shown.board.definition.filter, threads, shown.selectedId), readAt: Date.now() });
  redrawn();
}

/** Whether the thread shown next takes the place of one that left the list. */
let takesOver = false;

/**
 * A thread moved stays open while its list still shows it. When the list no longer does, it gives way to the next one, and the reader sees it go:
 * its line leaves the list and the thread fades, then the next one comes up in its place. The list read is the one shown next; the thread is asked with it.
 */
async function movedOn(shown: ListShown, detail: () => Child): Promise<void> {
  const next = nextIn(shown);
  if (shown.selectedId) threadComing(shown.selectedId);
  const threads = await reread(shown, searchOf(shown), true, boardAfterMove);
  takesOver = Boolean(threads && !threads.some((e) => e.id === shown.selectedId));
  if (!threads) return showPage();
  if (!takesOver) return showPageAsRead();
  await Promise.all([cardLeaving(shown.cards.get(shown.selectedId ?? 0)), readingLeaving(detail())]);
  showAt(next);
}

/** In a list, a thread moved out of it gives way to the next one, which the reader goes on with; one moved within it, or replied to, stays open; a draft kept or dropped is said by its card. */
const afterIn = (shown: ListShown, kept: () => void, detail: () => Child): After => ({ moved: () => void movedOn(shown, detail), replied: showPage, kept });

/**
 * What the head of a list holds besides its title and its search: since when, which a small screen shows once a moment is chosen, offering
 * it in the menu of the board until then; the filters, always shown; the fetch button; that menu, which shows the process as a kanban.
 */
function headOf(shown: ListShown, threads: ThreadSummary[], mailboxes: Mailbox[], search: string): { highlight: HTMLElement; filters: HTMLElement; action: Child } {
  const { board } = shown;
  const highlight = sinceControl({ changed: threads.filter((e) => e.changes).length });
  const filters = filterButton(withWriting(board, shown.writing.length), mailboxes, { list: true, search });
  return { highlight, filters, action: [fetchButton(mailboxes, true), boardMenu(board, mailboxes, [highlight], shownToggle(board.definition.origin, true, hrefOf(board)))] };
}

/** Shows a board as a list, with the thread the address names open beside it, or the new email written there. Searching and ticking change the list only: a thread open, a reply being written, stay as they are. */
export async function showBoardList({ board, threads, readAt }: BoardRead, { threadId, search, opened, composing }: Open, prompts: Prompt[], mailboxes: Mailbox[]): Promise<void> {
  const shown: ListShown = { board, view: viewOf(board, search), threads: keepsOpen(board.definition.filter, shownOf(threads), threadId), readAt, selectedId: threadId, cards: new Map(), writing: (await newEmailsOn(board, composing)).map(({ card }) => card) };
  const here = (): string => hrefOf(board, searchOf(shown));
  const places = slots();
  const again = (): void => redraw(shown, places, mailboxes);
  const after = afterIn(shown, () => void relisted(shown, again), () => detail);
  const detail: Child = threadId ? await threadDetail(threadId, opened, prompts, readingFrom(board, search, threadId, mailboxes), after) : await newEmailOn(board, composing, mailboxes);
  if (takesOver) readingArriving(detail);
  takesOver = false;
  shell(MailboxView({
    place: here, title: board.title, search: searchField(search, (text) => void searched(shown, text, again)), ...headOf(shown, threads, mailboxes, search),
    tools: [places.scope.element, places.bar.element],
    empty: null, backHref: here(), backLabel: t('mailbox.back'),
    idle: places.idle.element, detail, items: [places.items.element],
  }));
  again();
  onComingBack(() => shown.readAt, () => void relisted(shown, again));
}
