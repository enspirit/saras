// Writing an email that answers none (decision 0072), on the board the member is looking at, where a thread of it is read (decision
// 0075). The member says from which mailbox, to whom, its subject and what it says, then sends it, which nothing confirms: it leaves
// a moment later, and is taken back until then, as a reply is. Until it is sent, what is written is kept as their draft by itself,
// and its card on the board opens it again: a member writes several. The path at the top right says the step its thread begins in, which the board says, or the column
// of the kanban the member came from; once the email is sent, it is where its thread is sorted, as any thread is.

import type { Mailbox } from '../../shared/mailbox.ts';
import type { NewEmail } from '../../shared/new-email.ts';
import type { FileToSend } from '../../shared/file-to-send.ts';
import { attachFileToNewEmail, readNewEmail, removeFileFromNewEmail, sendNewEmail } from '../api/composing.ts';
import { markEmail } from '../api/sorting.ts';
import { t } from '../i18n.ts';
import { showPage } from '../navigation.ts';
import { run } from '../operation.ts';
import { me, session } from '../session.ts';
import { ActionButton, guard, messageOf, notify } from './actions.ts';
import { numberOfNew } from './board-addresses.ts';
import { hrefOf, newEmailHref } from './boards-on-screen.ts';
import type { BoardOnScreen } from './boards-on-screen.ts';
import { newEmailHelp } from './asking-the-ai.ts';
import { readPrompts } from '../api/prompts.ts';
import { knownFor } from './blanks.ts';
import { readyReplies } from './ready-replies.ts';
import { attributesOf } from './email-attributes.ts';
import { filesAttached } from './files-attached.ts';
import { nameOfStep, pathOf } from './marks.ts';
import { begunWith } from './new-email-context.ts';
import type { DraftKeeper } from './draft-keeper.ts';
import { keepNewEmail } from './new-email-kept.ts';
import { leaveNow, newEmailLeavingRow } from './new-email-leaving.ts';
import type { NewEmailLeaves } from './new-email-leaving.ts';
import { headOf, startWriting, writtenIn } from './new-email-written.ts';
import type { NewEmailWriting } from './new-email-written.ts';
import { called } from './people.ts';
import { pathWords } from './reading.ts';
import { showAt } from './thread-shown.ts';
import { Notice } from '../ui/atoms/notice.ts';
import { Link } from '../ui/atoms/text.ts';
import type { Child } from '../ui/dom.ts';
import { EmptyState } from '../ui/molecules/empty-state.ts';
import { Block } from '../ui/molecules/field.ts';
import { ThreadMessage, ThreadMessages } from '../ui/molecules/thread-message.ts';
import { WorkflowPath } from '../ui/molecules/workflow-path.ts';
import { Reading, ThreadTitle } from '../ui/organisms/reading.ts';
import { ReplyArea } from '../ui/organisms/reply-area.ts';

/** The new email that was just taken back: the page says so as it opens, once. */
let takenBack = false;

/** Where the thread a new email began is read: on the board it was written on, which is shown alone once the email was dropped. */
const whereBegun = (board: BoardOnScreen, threadId?: number): string => hrefOf(board, '', threadId);

/** The path of the workflow, for a thread that will begin in `step`: a step picked is where it begins. */
const pathFrom = (step: string, onMove: (key: string) => unknown): Child => WorkflowPath({ steps: pathOf(step), ...pathWords(), onMove });

/** What the panel shows: the title, the path at its top right, and the new email as the only row of a thread that is not begun yet. */
const sheet = (path: Child, row: HTMLElement, toolbar: Child = null): HTMLElement =>
  Reading({ header: ThreadTitle({ subject: t('newEmail.title'), actions: path }), toolbar, place: 'new-email' }, ThreadMessages(row));

/**
 * The values its thread will begin with, under its title as those of a thread are: those the board says, shown at once and changed
 * there. Nothing is asked of the server for one: it is kept with the draft, as the rest is.
 */
const valuesOf = (w: NewEmailWriting): Child => attributesOf({ attributes: w.attributes, give: () => Promise.resolve(), after: () => w.changed() }, session.attributes);

/** SendNewEmail. Nothing is asked first, and its draft is no longer kept meanwhile: the panel then shows it leaving. */
async function send(w: NewEmailWriting, keeper: DraftKeeper, board: BoardOnScreen): Promise<void> {
  await keeper.settle();
  try {
    const { id } = await w.number.ask((id) => run(sendNewEmail, { ...writtenIn(w), id }));
    showAt(newEmailHref(board, id));
  } catch (e) {
    keeper.resume();
    throw e;
  }
}

/** What to know before writing: that it was taken back and nothing was sent; why one that was sent did not leave. */
function notices(draft: NewEmail | null): Child {
  const undone = takenBack;
  takenBack = false;
  return [undone && Block(Notice('info', t('newEmail.takenBack'))), draft?.notSent && Block(Notice('warn', t('newEmail.notSent', { reason: t(`server.${draft.notSent}`) })))];
}

/** Its address names it from the moment it has a number, and no more once nothing is kept of it: the page is not shown again for that. */
const namedAt = (href: string): void => history.replaceState(null, '', href);

/** The ready replies of the organisation, in the tool bar of the editor once they are read. */
function withReadyReplies(w: ReturnType<typeof startWriting>): ReturnType<typeof startWriting> {
  void readPrompts().then((prompts) => {
    const tool = readyReplies(prompts, { editor: w.editor, known: knownFor(), changed: () => w.changed() });
    if (tool) w.editor.addTool(tool);
  });
  return w;
}

/** The cursor goes where the member writes next, but on a phone, where it would open the keyboard: whom it goes to while nobody is said, as a forward opens; else its text. */
const focusIn = (w: NewEmailWriting): void => {
  if (!matchMedia('(pointer: coarse)').matches) requestAnimationFrame(() => (w.to.getValues().length ? w.editor.focus() : w.to.focus()));
};

/** The new email being written: the path says where its thread begins, and a step picked there is kept with the draft. */
function writing(draft: NewEmail | null, waiting: FileToSend[], mailboxes: Mailbox[], board: BoardOnScreen, asked: string | null): HTMLElement {
  const w = withReadyReplies(startWriting(draft, mailboxes, begunWith(board.definition.filter, asked, mailboxes.map(({ id }) => id), draft), (id) => namedAt(newEmailHref(board, id ?? w.step))));
  const files = filesAttached(waiting, { attach: (file) => w.number.ask((id) => run(attachFileToNewEmail, file, id, { mailboxId: w.mailboxId, step: w.step, attributes: w.attributes })), remove: (fileId) => run(removeFileFromNewEmail, w.number.known() ?? 0, fileId), changed: () => w.changed() });
  w.files = files.count;
  const keeper = keepNewEmail(w, draft, () => showAt(whereBegun(board)));
  // The path is made anew where it stands each time a step is picked: it measures the room it has by itself.
  const begin = (key: string): void => {
    const next = pathFrom(key, begin) as HTMLElement;
    path.replaceWith(next);
    Object.assign(w, { step: key });
    path = next;
    w.changed();
  };
  let path = pathFrom(w.step, begin) as HTMLElement;
  const sendButton = ActionButton(t('composer.send'), t('composer.sending'), () => send(w, keeper, board), { variant: 'primary', icon: 'send' });
  const area = ReplyArea({ label: t('newEmail.title'), notice: notices(draft), recipients: headOf(w), write: w.editor.element, files: files.element, help: newEmailHelp(w.editor, () => w.changed()), helpLabel: t('composer.help'), actions: [sendButton, files.button, keeper.status], aside: keeper.discard, alone: true });
  focusIn(w);
  const row = { who: called(me().name, me().email), snippet: '', when: '', sent: true, glyph: 'pencil' as const, way: t('reading.beingWritten') };
  return sheet(path, ThreadMessage(row, { address: t('newEmail.beginsThread'), when: '', body: area, flush: true, fills: true }), valuesOf(w));
}

/** What follows what becomes of a new email that is leaving: its draft again, or the thread it began, open where it stands. */
const leavesOf = (board: BoardOnScreen): NewEmailLeaves => ({
  undone: () => ((takenBack = true), showPage()),
  left: (begun) => (begun ? showAt(whereBegun(board, begun.threadId)) : showPage()),
  refused: () => showPage(),
  again: () => showPage(),
});

/**
 * Sorting a new email that is leaving: it leaves first, at once, then the thread it began is put in the step picked (decision 0067).
 * Where the server was first to hand it over, the thread is not known here: nothing is moved, nothing says it was, and it is found
 * where it began. A move that is refused is said, and the thread is shown where it stands.
 */
const sortedAs = (id: number, board: BoardOnScreen) => guard(async (to: string): Promise<void> => {
  const begun = await leaveNow(id, { left: () => {}, refused: () => showPage() });
  if (!begun) return showPage();
  try {
    await run(markEmail, begun.emailId, to);
    notify(t('composer.marked', { label: nameOfStep(to) }));
  } catch (e) {
    notify(messageOf(e), true);
  }
  showAt(whereBegun(board, begun.threadId));
});

/** The new email that is leaving: its row counts, and the path sorts the thread it begins. */
const leavingSheet = (leaving: NewEmail, files: number, board: BoardOnScreen): HTMLElement => sheet(pathFrom(leaving.step, sortedAs(leaving.id, board)), newEmailLeavingRow(leaving, leavesOf(board), files));

/** With no mailbox to write from, the panel says so, and where one is connected. */
const noMailbox = (): HTMLElement => EmptyState(t('newEmail.noMailbox'), { icon: 'plug', title: t('newEmail.title'), action: Link(t('nav.mailboxes'), '#/mailboxes') });

/** The new email of a number, as it now is: being written, or sent and still leaving. Once it left, the thread it began is shown in its place; dropped, the board alone. */
async function kept(id: number, board: BoardOnScreen, mailboxes: Mailbox[]): Promise<HTMLElement | null> {
  const { newEmail: mine, files, left } = await readNewEmail(id);
  if (!mine) return showAt(whereBegun(board, left?.threadId)), null;
  return mine.mode === 'leaving' ? leavingSheet(mine, files.length, board) : writing(mine, files, mailboxes, board, null);
}

/**
 * The new email written on a board, when its address says one is (`asked`): the one of the number it names; else an empty one, for a
 * thread that begins in the step it names, or where the board says. What a board shows where it shows a thread: `null` when none is written.
 */
export async function newEmailOn(board: BoardOnScreen, asked: string | null, mailboxes: Mailbox[]): Promise<HTMLElement | null> {
  if (asked === null) return null;
  if (!mailboxes.length) return noMailbox();
  const id = numberOfNew(asked);
  return id ? kept(id, board, mailboxes) : writing(null, [], mailboxes, board, asked);
}
