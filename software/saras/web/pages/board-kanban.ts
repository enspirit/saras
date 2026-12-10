// A board shown as a kanban, when its definition says so: its threads as cards in the columns of the workflow, one per step. A
// card is dragged to say where its thread stands, from any column to any other: the same move a
// member makes with the buttons of the reading pane. A card opened shows its thread over the kanban.
// What its cards show, and whether a reply is written from it, are its definition's to say, as in a list.

import type { Box, ThreadSummary } from '../../shared/email.ts';
import type { Mailbox } from '../../shared/mailbox.ts';
import type { Prompt } from '../../shared/prompt.ts';
import { STEPS } from '../../shared/workflow.ts';
import { markEmail } from '../api/sorting.ts';
import { t } from '../i18n.ts';
import { fmtWhen } from '../i18n/dates.ts';
import { showPage } from '../navigation.ts';
import { messageOf, toast } from './actions.ts';
import type { Open } from './board-addresses.ts';
import { boardControls, fetchButton, lastFetchOf } from './board-parts.ts';
import type { BoardRead } from './board-threads.ts';
import { attributesShownBy, boardOfStep, hrefOf, readingFrom } from './boards-on-screen.ts';
import type { BoardOnScreen } from './boards-on-screen.ts';
import { entryOfThread } from './thread-entry.ts';
import { threadDetail } from './thread-reading.ts';
import { showAt } from './thread-shown.ts';
import { shell } from './shell.ts';
import { Button } from '../ui/atoms/button.ts';
import { ThreadCard } from '../ui/molecules/thread-card.ts';
import { KanbanColumn, KanbanView } from '../ui/organisms/kanban.ts';

/** How many cards a column shows before the way to show more. */
const SHOWN_AT_FIRST = 20;
/** The board is read again after a while, while no card waits and none is dragged. */
const REFRESH_MS = 60_000;

/** The kanban on screen: its board, the card being dragged, and whether a thread is open over it. */
interface OnScreen {
  board: BoardOnScreen;
  /** The mailboxes the member sees: a card names its shared mailbox when there are several. */
  mailboxes: Mailbox[];
  dragged: { thread: ThreadSummary; from: Box } | null;
  waiting: boolean;
}

let refresh: ReturnType<typeof setTimeout> | undefined;

/** One thread as a card, as a list shows it: opening it shows it in a panel over the kanban. */
const cardOf = (e: ThreadSummary, from: Box, screen: OnScreen): HTMLButtonElement =>
  ThreadCard({
    ...entryOfThread(e, { mailboxes: screen.mailboxes, attributes: attributesShownBy(screen.board) }),
    raised: true,
    onClick: () => (location.hash = hrefOf(screen.board, '', e.id)),
    drag: { onStart: () => (screen.dragged = { thread: e, from }), onEnd: () => (screen.dragged = null) },
  });

/** Puts the thread where it was dropped, named by the latest email it received, then shows the board again as it now is. */
async function move(thread: ThreadSummary, to: Box): Promise<void> {
  try {
    await markEmail(thread.emailId, to);
  } catch (e) {
    toast(messageOf(e), true);
  }
  showPage();
}

/** What a drop on a column does: the thread of the card stands where it was dropped. */
const dropOn = (to: Box, screen: OnScreen) => ({
  accepts: () => Boolean(screen.dragged && screen.dragged.from !== to),
  onDrop: () => {
    const { thread } = screen.dragged ?? {};
    if (thread) void move(thread, to);
  },
});

/** A column of the kanban: the threads of one box, the first ones as cards, the others a click away. */
function columnOf(box: Box, label: string, emails: ThreadSummary[], screen: OnScreen): HTMLElement {
  const column = (shown: number): HTMLElement => {
    const rest = emails.length - shown;
    const more = rest > 0 && Button(t('boards.showMore', { count: Math.min(rest, SHOWN_AT_FIRST) }), { variant: 'ghost', size: 'small', block: true, onClick: () => { const next = column(shown + SHOWN_AT_FIRST); built.replaceWith(next); built = next; } });
    return KanbanColumn({
      title: label, count: emails.length, empty: t('boards.columnEmpty'), more,
      cards: emails.slice(0, shown).map((e) => cardOf(e, box, screen)),
      drop: dropOn(box, screen),
    });
  };
  let built = column(SHOWN_AT_FIRST);
  return built;
}

/** A board as a kanban: its threads in the columns of the steps, with the board's controls. A decision about the thread open closes it: the card is where it now stands. */
export async function showBoardKanban({ board, threads }: BoardRead, { threadId, opened }: Open, prompts: Prompt[], mailboxes: Mailbox[]): Promise<void> {
  const close = (): void => showAt(hrefOf(board));
  const open = threadId ? await threadDetail(threadId, opened, prompts, readingFrom(board, '', threadId), { moved: close, replied: close, kept: () => {} }) : null;
  // While a thread is open, the board is not read again under it: its cards say what waits once the thread is closed.
  const screen: OnScreen = { board, mailboxes, dragged: null, waiting: Boolean(open) };
  const columns = STEPS.map((step) => columnOf(step.key, boardOfStep(step).title, threads.filter((e) => e.status === step.key), screen));
  const lastFetch = lastFetchOf(mailboxes);
  shell(KanbanView({
    title: board.title, count: board.count || null,
    meta: lastFetch ? t('mailbox.fetchedAt', { time: fmtWhen(lastFetch) }) : undefined,
    action: [fetchButton(mailboxes), boardControls(board)],
    columns,
    detail: open,
    onClose: () => (location.hash = hrefOf(board)),
  }));
  refreshLater(screen);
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
