// A board seen as a kanban: its emails as cards in the columns of the mail process. A card is
// dragged to say where its email stands, through the corrections a member already makes in the
// list; dropped on Answered, it waits for how to reply. The AI is asked only on that click.

import type { Box, EmailSummary } from '../../shared/email.ts';
import { BOXES } from '../../shared/email.ts';
import type { Prompt } from '../../shared/prompt.ts';
import { readBoard } from '../api/boards.ts';
import { readEmail } from '../api/emails.ts';
import { readMailboxes } from '../api/mailboxes.ts';
import { readPrompts } from '../api/prompts.ts';
import { writeWithPrompt } from '../api/replying.ts';
import { ignoreEmail, markNoReplyNeeded, moveBackToHandle } from '../api/sorting.ts';
import { t } from '../i18n.ts';
import { fmtDate, fmtWhen } from '../i18n/dates.ts';
import { showPage } from '../navigation.ts';
import { ActionButton, guard, messageOf, toast } from './actions.ts';
import { kanbanControls, kanbanHref } from './board.ts';
import { BOXES_ON_SCREEN } from './boxes.ts';
import { lastFetchOf } from './email-list-parts.ts';
import { valuesOf } from './emails.ts';
import { emailDetail } from './reading.ts';
import { shell } from './shell.ts';
import { me, refreshBoards } from '../session.ts';
import { Badge } from '../ui/atoms/badge.ts';
import { Button } from '../ui/atoms/button.ts';
import { Notice } from '../ui/atoms/notice.ts';
import { Slot } from '../ui/atoms/slot.ts';
import type { SlotHandle } from '../ui/atoms/slot.ts';
import { KanbanCard, KanbanNote, KanbanPending } from '../ui/molecules/kanban-card.ts';
import { KanbanColumn, KanbanView } from '../ui/organisms/kanban.ts';

/** Where a card may be dragged from each column. Answered keeps its cards: a reply cannot be taken back. */
const MOVES: Record<Box, Box[]> = { todo: ['none', 'ignored', 'sent'], none: ['todo', 'ignored'], ignored: ['todo', 'none'], sent: [] };
/** The correction that puts an email in a column; Answered is reached by replying. */
const CORRECTIONS: Partial<Record<Box, (id: number) => Promise<unknown>>> = { todo: moveBackToHandle, none: markNoReplyNeeded, ignored: ignoreEmail };

/** How many cards a column shows before the way to show more. */
const SHOWN_AT_FIRST = 20;
/** The board is read again after a while, while no card waits and none is dragged. */
const REFRESH_MS = 60_000;

/** The kanban on screen: its board, the prompts, the card being dragged, the place of a card waiting on Answered. */
interface OnScreen {
  boardId: number;
  prompts: Prompt[];
  dragged: { email: EmailSummary; from: Box; card: HTMLElement } | null;
  pending: SlotHandle;
  waiting: boolean;
}

let refresh: ReturnType<typeof setTimeout> | undefined;

/** One email as a card: opening it shows it in a panel over the kanban. */
const cardOf = (e: EmailSummary, from: Box, screen: OnScreen | null): HTMLButtonElement =>
  KanbanCard({
    from: e.fromName || e.fromAddr,
    date: fmtDate(e.date),
    subject: e.subject || t('mailbox.noSubject'),
    snippet: e.snippet,
    tags: [e.replyMode === 'draft' && Badge(t('mailbox.draft'), 'neutral'), valuesOf(e)],
    onClick: screen ? () => (location.hash = kanbanHref(screen.boardId, e.id)) : undefined,
    drag: screen && MOVES[from].length ? { onStart: (card) => (screen.dragged = { email: e, from, card }), onEnd: () => (screen.dragged = null) } : undefined,
  });

/** Puts the email where it was dropped, then shows the board again as it now is. */
async function move(email: EmailSummary, to: Box): Promise<void> {
  try {
    await CORRECTIONS[to]?.(email.id);
  } catch (e) {
    toast(messageOf(e), true);
  }
  showPage();
}

/** The prompt to reply with: the one that suits the email, or else the first. */
const promptFor = (suggested: number | null, prompts: Prompt[]): Prompt | undefined => prompts.find((p) => p.id === suggested) ?? prompts[0];

/** The ways to reply to a card dropped on Answered: with the AI and the prompt that suits, by oneself, or not now. */
async function askHowToReply(email: EmailSummary, card: HTMLElement, screen: OnScreen): Promise<void> {
  const open = () => (location.hash = kanbanHref(screen.boardId, email.id));
  const cancel = () => { screen.waiting = false; screen.pending.show(); card.hidden = false; };
  const prompt = me().hasKey ? promptFor((await readEmail(email.id)).suggestedPromptId, screen.prompts) : undefined;
  const withAi = !me().hasKey
    ? KanbanNote(t('composer.noAiTitle'))
    : prompt
      ? ActionButton(t('boards.replyWith', { prompt: prompt.name }), t('composer.working'), async () => { await writeWithPrompt(email.id, '', prompt.id); open(); }, { variant: 'ai', icon: 'sparkles', block: true })
      : KanbanNote(t('composer.noPrompt'));
  screen.waiting = true;
  card.hidden = true;
  screen.pending.show(KanbanPending(cardOf(email, 'sent', null),
    Notice('warn', t('boards.howToReply')),
    withAi,
    Button(t('boards.writeMyself'), { icon: 'pen-line', block: true, onClick: open }),
    Button(t('common.cancel'), { variant: 'ghost', block: true, onClick: cancel }),
  ));
}

/** What a drop on a column does: a correction, or on Answered, the choice of how to reply. */
const dropOn = (to: Box, screen: OnScreen) => ({
  accepts: () => Boolean(screen.dragged && MOVES[screen.dragged.from].includes(to)),
  onDrop: () => {
    const { email, card } = screen.dragged ?? {};
    if (!email || !card) return;
    if (to === 'sent') void askHowToReply(email, card, screen).catch((e: unknown) => toast(messageOf(e), true));
    else void move(email, to);
  },
});

/** A column of the kanban: the emails of one box, the first ones as cards, the others a click away. */
function columnOf(box: Box, label: string, emails: EmailSummary[], screen: OnScreen): HTMLElement {
  const column = (shown: number): HTMLElement => {
    const rest = emails.length - shown;
    const more = rest > 0 && Button(t('boards.showMore', { count: Math.min(rest, SHOWN_AT_FIRST) }), { variant: 'ghost', size: 'small', block: true, onClick: () => { const next = column(shown + SHOWN_AT_FIRST); built.replaceWith(next); built = next; } });
    return KanbanColumn({
      title: label, count: emails.length, empty: t('boards.columnEmpty'), more,
      cards: emails.slice(0, shown).map((e) => cardOf(e, box, screen)),
      pending: box === 'sent' ? screen.pending.element : undefined,
      drop: dropOn(box, screen),
    });
  };
  let built = column(SHOWN_AT_FIRST);
  return built;
}

/** A board as a kanban: its emails in four columns, To reply, Answered, Solved, Archive, with the board's controls. */
export const boardKanbanPage = guard(async (boardId: number, openId: number | null) => {
  const [{ board, emails }, prompts, mailboxes, open] = await Promise.all([readBoard(boardId), readPrompts(), readMailboxes(), openId ? readEmail(openId) : null, refreshBoards()]);
  // While an email is open, the board is not read again under it: the reply being written would be lost.
  const screen: OnScreen = { boardId: board.id, prompts, dragged: null, pending: Slot(), waiting: Boolean(open) };
  const columns = BOXES_ON_SCREEN.map((box) => {
    const statuses: readonly string[] = BOXES[box.id];
    return columnOf(box.id, t(box.label), emails.filter((e) => statuses.includes(e.status)), screen);
  });
  const lastFetch = lastFetchOf(mailboxes);
  shell(KanbanView({
    title: board.name, count: board.count || null,
    meta: lastFetch ? t('mailbox.fetchedAt', { time: fmtWhen(lastFetch) }) : undefined,
    action: kanbanControls(board, mailboxes),
    columns,
    detail: open && emailDetail(open, prompts, kanbanHref(board.id)),
    onClose: () => (location.hash = kanbanHref(board.id)),
  }));
  refreshLater(screen);
});

/** Reads the board again in a while, unless another page is shown by then; later still while a card waits or is dragged. */
function refreshLater(screen: OnScreen): void {
  const here = location.hash;
  clearTimeout(refresh);
  refresh = setTimeout(function again() {
    if (location.hash !== here) return;
    if (screen.waiting || screen.dragged) refresh = setTimeout(again, REFRESH_MS);
    else showPage();
  }, REFRESH_MS);
}
