// A board shown as a kanban, when its definition says so: its threads as cards in the columns of the workflow, one per step. A
// card is dragged to say where its thread stands, from any column to any other: the same move a
// member makes on the path of the reading pane. A card opened shows its thread over the kanban, which a reply leaves open; a new
// email is written there too, from the menu of a column, for a thread that begins in it (decision 0075).
// The new emails the member is writing have a card each, in the column their thread begins in (new-emails-on-board.ts).
// What its cards show, and whether a reply is written from it, are its definition's to say, as in a list. A column its filters leave out
// is folded at first, and still takes a card dropped on it (columns-folded.ts).

import type { Box, ThreadSummary } from '../../shared/email.ts';
import type { Mailbox } from '../../shared/mailbox.ts';
import type { Prompt } from '../../shared/prompt.ts';
import { STEPS } from '../../shared/workflow.ts';
import { markEmail } from '../api/sorting.ts';
import { t } from '../i18n.ts';
import { showPage, showPageAsRead, smallScreen } from '../navigation.ts';
import { messageOf, notice, notify } from './actions.ts';
import type { Open } from './board-addresses.ts';
import { boardMenu, fetchButton, fetchedSaid, kanbanSearch } from './board-parts.ts';
import { changedSince, onlyChanged, sinceControl } from './since.ts';
import { onComingBack } from './coming-back.ts';
import { boardAfterMove, openFrom, readBoardOnScreen } from './board-threads.ts';
import type { BoardRead } from './board-threads.ts';
import { attributesShownBy, boardOfStep, hrefOf, newEmailHref, readingFrom } from './boards-on-screen.ts';
import type { BoardOnScreen } from './boards-on-screen.ts';
import { foldOf } from './columns-folded.ts';
import { newEmailOn } from './new-email.ts';
import { newEmailsOn } from './new-emails-on-board.ts';
import type { NewEmailCard } from './new-emails-on-board.ts';
import { filterButton, processFilters } from './process-filters.ts';
import { processToggle } from './process-shown.ts';
import { withWriting } from './last-word.ts';
import { entryOfThread } from './thread-entry.ts';
import { threadDetail } from './thread-reading.ts';
import { showAt, threadComing } from './thread-shown.ts';
import { shell } from './shell.ts';
import { alwaysAfter } from './sender-of-thread.ts';
import { Button } from '../ui/atoms/button.ts';
import { ActionsMenu } from '../ui/molecules/menu.ts';
import { ThreadCard, cardLeaving } from '../ui/molecules/thread-card.ts';
import { KanbanColumn, KanbanView, panelClosed } from '../ui/organisms/kanban.ts';
import type { KanbanViewOptions } from '../ui/organisms/kanban.ts';
import { run } from '../operation.ts';

/** How many cards a column shows before the way to show more. */
const SHOWN_AT_FIRST = 20;
/** The board is read again after a while, while no card waits and none is dragged. */
const REFRESH_MS = 60_000;

/** The kanban on screen: its board, the card being dragged, and whether a thread is open over it. */
interface OnScreen {
  board: BoardOnScreen;
  /** The board as it was read, handed to the page a card opens. */
  read: BoardRead;
  /** The mailboxes the member sees: a card names its shared mailbox when there are several. */
  mailboxes: Mailbox[];
  dragged: { thread: ThreadSummary; from: Box } | null;
  /** The cards on screen, by their thread. */
  cards: Map<number, HTMLElement>;
  /** The new emails the member writes that the board shows: each has a card at the top of the column its thread begins in. */
  writing: NewEmailCard[];
  waiting: boolean;
}

let refresh: ReturnType<typeof setTimeout> | undefined;

/** One thread as a card, as a list shows it: opening it shows it in a panel over the kanban. */
function cardOf(e: ThreadSummary, from: Box, screen: OnScreen): HTMLButtonElement {
  const card = ThreadCard({
    ...entryOfThread(e, { mailboxes: screen.mailboxes, attributes: attributesShownBy(screen.board) }),
    raised: true,
    onClick: () => openFrom(screen.read, hrefOf(screen.board, '', e.id)),
    onComing: () => threadComing(e.id, e.emailId),
    drag: { onStart: () => (screen.dragged = { thread: e, from }), onEnd: () => (screen.dragged = null) },
  });
  screen.cards.set(e.id, card);
  return card;
}

/**
 * The thread open was moved. It stays open while the board still shows it: its card is where it now stands. When the board no longer does,
 * its panel closes and its card leaves the kanban before the reader's eyes. The board read is the one shown next; the thread is asked with it.
 */
async function movedOn(screen: OnScreen, threadId: number, kanban?: HTMLElement): Promise<void> {
  threadComing(threadId);
  const read = await boardAfterMove(screen.board.definition.origin, '', screen.board.definition.filter).catch(() => null);
  if (!read) return showPage();
  if (read.threads.some((e) => e.id === threadId)) return showPageAsRead();
  if (kanban) await panelClosed(kanban);
  await cardLeaving(screen.cards.get(threadId));
  showAt(hrefOf(screen.board));
}

/**
 * Puts the thread where it was dropped, named by the latest email it received, then shows the board again as it now is. A thread to
 * sort put away is told by the notice, with Always (decisions 0122, 0123).
 */
async function move(thread: ThreadSummary, from: Box, to: Box): Promise<void> {
  try {
    await run(markEmail, thread.emailId, to);
    const always = alwaysAfter({ fromAddr: thread.fromAddr, mailbox: thread.mailbox, ours: thread.firstIsOurs, called: thread.title || thread.subject }, from, to);
    if (always) notice.show(always);
    else notice.hide();
  } catch (e) {
    notify(messageOf(e), true);
  }
  showPage();
}

/** What a drop on a column does: the thread of the card stands where it was dropped. */
const dropOn = (to: Box, screen: OnScreen) => ({
  accepts: () => Boolean(screen.dragged && screen.dragged.from !== to),
  onDrop: () => {
    const { thread, from } = screen.dragged ?? {};
    if (thread && from) void move(thread, from, to);
  },
});

/** How a column counts its threads: `count` stand there, more than are read when there are many; while what changed is highlighted, `changed` of them did. */
type Counted = { count?: number; changed?: number };

/** A column of the kanban: the threads of one box, the first ones as cards, the others a click away. */
function columnOf(box: Box, label: string, emails: ThreadSummary[], screen: OnScreen, { count = emails.length, changed }: Counted): HTMLElement {
  const column = (shown: number): HTMLElement => {
    const rest = emails.length - shown;
    const more = rest > 0 && Button(t('boards.showMore', { count: Math.min(rest, SHOWN_AT_FIRST) }), { variant: 'ghost', size: 'small', block: true, onClick: () => { const next = column(shown + SHOWN_AT_FIRST); built.replaceWith(next); built = next; } });
    const cards = [...screen.writing.filter(({ step }) => step === box).map(({ card }) => card), ...emails.slice(0, shown).map((e) => cardOf(e, box, screen))];
    return KanbanColumn({
      title: label, count, changed, empty: t('boards.columnEmpty'), more, cards,
      drop: dropOn(box, screen), fold: foldOf(screen.board, box, cards.length > 0),
      action: ActionsMenu(t('boards.columnMenu', { step: label }), [{ label: t('nav.newEmail'), icon: 'pen-line', onPick: () => void (location.hash = newEmailHref(screen.board, box)) }]),
    });
  };
  let built = column(SHOWN_AT_FIRST);
  return built;
}

/** A board as a kanban: its threads in the columns of the steps, with the board's controls. A move of the thread open that takes it off the board closes it. Another move, or a reply, leaves it open. */
/** The columns of the kanban, one per step: while what changed is highlighted, each says how many did; with only those shown, the others are left out. */
const columnsOf = ({ threads, counts, changed }: BoardRead, screen: OnScreen): HTMLElement[] => STEPS.map((step) => columnOf(step.key, boardOfStep(step).title,
  threads.filter((e) => e.status === step.key && (!onlyChanged() || e.changes)), screen, { count: counts?.[step.key], changed: changedSince() && changed?.[step.key] }));

/**
 * What the head of a kanban holds besides its title and its search. On a phone, the head of a list: since when, offered in the menu of the board
 * until a moment is chosen, and the filters as the glyph of their button, before the loop; on a wider screen, since when and the filters by name, after a hairline.
 */
function headOf({ board, mailboxes, writing }: OnScreen, changed: number): Pick<KanbanViewOptions, 'action' | 'highlight' | 'filters'> {
  const highlight = sinceControl({ changed });
  const small = smallScreen();
  const filtered = withWriting(board, writing.length);
  return {
    action: [processToggle(board.definition.origin, false, hrefOf(board)), fetchButton(mailboxes, true), boardMenu(board, mailboxes, small ? [highlight] : [])],
    highlight, filters: small ? filterButton(filtered, mailboxes, { list: true }) : processFilters(filtered, mailboxes),
  };
}

export async function showBoardKanban({ board, threads, counts, changed, readAt }: BoardRead, { threadId, opened, composing }: Open, prompts: Prompt[], mailboxes: Mailbox[]): Promise<void> {
  // While a thread is open or a new email is written, the board is not read again under it: its cards say what waits once the thread is closed.
  const screen: OnScreen = { board, read: { board, threads, counts, readAt }, mailboxes, dragged: null, cards: new Map(), writing: await newEmailsOn(board, composing, true), waiting: Boolean(threadId) || composing !== null };
  let kanban: HTMLElement | undefined;
  const moved = (): void => void movedOn(screen, threadId ?? 0, kanban);
  const open = threadId ? await threadDetail(threadId, opened, prompts, readingFrom(board, '', threadId, mailboxes), { moved, replied: showPage, kept: () => {} }) : await newEmailOn(board, composing, mailboxes);
  const columns = columnsOf({ board, threads, counts, changed, readAt }, screen);
  kanban = KanbanView({
    title: board.title,
    meta: fetchedSaid(mailboxes),
    search: kanbanSearch((text) => hrefOf(board, text)),
    ...headOf(screen, Object.values(changed ?? {}).reduce((sum, n) => sum + (n ?? 0), 0)),
    columns, detail: open,
    onClose: () => (location.hash = hrefOf(board)), closeLabel: t('boards.closeThread'),
  });
  shell(kanban);
  refreshLater(screen);
  onComingBack(() => screen.read.readAt, () => void (screen.waiting || screen.dragged || showPage()));
}

/** Reads the board again in a while, unless another page is shown by then; later still while a thread is open or a card is dragged. */
function refreshLater(screen: OnScreen): void {
  const here = location.hash;
  clearTimeout(refresh);
  refresh = setTimeout(function again() {
    if (location.hash !== here) return;
    if (screen.waiting || screen.dragged) refresh = setTimeout(again, REFRESH_MS);
    else showPage();
  }, REFRESH_MS);
}
