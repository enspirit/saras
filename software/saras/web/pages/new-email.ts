// NewEmailWriting an email that answers none (decision 0072). The member says from which mailbox, to whom, its subject and what it says,
// then sends it, which nothing confirms: it leaves a moment later, and is taken back until then, as a reply is. Until it is sent,
// what is written is kept as their draft by itself, and New email opens it again. The path at the top right says the step its
// thread begins in, the first of the workflow unless the member came from a column of the kanban; once the email is sent, it is
// where its thread is sorted, as any thread is.

import type { Mailbox } from '../../shared/mailbox.ts';
import type { NewEmail, NewEmailLeft } from '../../shared/new-email.ts';
import { FIRST_STEP, isStep, stepOf } from '../../shared/workflow.ts';
import type { FileToSend } from '../../shared/file-to-send.ts';
import { attachFileToNewEmail, readNewEmail, removeFileFromNewEmail, sendNewEmail } from '../api/composing.ts';
import { readMailboxes } from '../api/mailboxes.ts';
import { markEmail } from '../api/sorting.ts';
import { t } from '../i18n.ts';
import { home, showPage } from '../navigation.ts';
import { run } from '../operation.ts';
import { me } from '../session.ts';
import { ActionButton, guard, toast } from './actions.ts';
import { boardOfEveryStep, boardOfStep, hrefOf } from './boards-on-screen.ts';
import { filesAttached } from './files-attached.ts';
import { nameOfStep, pathOf } from './marks.ts';
import { keepNewEmail } from './new-email-kept.ts';
import { leaveNow, newEmailLeavingRow } from './new-email-leaving.ts';
import type { NewEmailLeaves } from './new-email-leaving.ts';
import { headOf, startWriting, writtenIn } from './new-email-written.ts';
import type { NewEmailWriting } from './new-email-written.ts';
import { called } from './people.ts';
import { pathWords } from './reading.ts';
import { shell } from './shell.ts';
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

/** Where the thread a new email began is read: on the process, or on the board of its step where a screen has no room for the process. */
const whereBegun = (step: string, threadId?: number): string =>
  hrefOf(home() === 'process' || !isStep(step) ? boardOfEveryStep() : boardOfStep(stepOf(step)), '', threadId);

/** The path of the workflow, for a thread that will begin in `step`: a step picked is where it begins. */
const pathFrom = (step: string, onMove: (key: string) => unknown): Child => WorkflowPath({ steps: pathOf(step), ...pathWords(), onMove });

/** The page: the title, the path at its top right, and the new email as the only row of a thread that is not begun yet. */
const sheet = (path: Child, row: HTMLElement): HTMLElement =>
  Reading({ header: ThreadTitle({ subject: t('newEmail.title'), actions: path }), place: 'new-email' }, ThreadMessages(row));

/** SendNewEmail. Nothing is asked first, and its draft is no longer kept meanwhile: the page then shows it leaving. */
async function send(w: NewEmailWriting, keeper: ReturnType<typeof keepNewEmail>): Promise<void> {
  await keeper.settle();
  try {
    await run(sendNewEmail, writtenIn(w));
  } catch (e) {
    keeper.resume();
    throw e;
  }
  showPage();
}

/** What to know before writing: that it was taken back and nothing was sent; why one that was sent did not leave. */
function notices(draft: NewEmail | null): Child {
  const undone = takenBack;
  takenBack = false;
  return [undone && Block(Notice('info', t('newEmail.takenBack'))), draft?.notSent && Block(Notice('warn', t('newEmail.notSent', { reason: t(`server.${draft.notSent}`) })))];
}

/** The new email being written: the path says where its thread begins, and a step picked there is kept with the draft. */
function writing(draft: NewEmail | null, waiting: FileToSend[], mailboxes: Mailbox[], step: string): HTMLElement {
  const w = startWriting(draft, mailboxes, step);
  const files = filesAttached(waiting, { attach: (file) => run(attachFileToNewEmail, file), remove: (id) => run(removeFileFromNewEmail, id) });
  w.files = files.count;
  const keeper = keepNewEmail(w, draft, () => showAt(whereBegun(w.step)));
  // The path is made anew where it stands each time a step is picked: it measures the room it has by itself.
  const begin = (key: string): void => {
    const next = pathFrom(key, begin) as HTMLElement;
    path.replaceWith(next);
    Object.assign(w, { step: key });
    path = next;
    w.changed();
  };
  let path = pathFrom(step, begin) as HTMLElement;
  const sendButton = ActionButton(t('composer.send'), t('composer.sending'), () => send(w, keeper), { variant: 'primary', icon: 'send' });
  const area = ReplyArea({ label: t('newEmail.title'), notice: notices(draft), recipients: headOf(w), write: w.editor.element, files: files.element, help: null, actions: [sendButton, files.button, keeper.status], aside: keeper.discard });
  if (!matchMedia('(pointer: coarse)').matches) requestAnimationFrame(() => (draft ? w.editor.focus() : w.to.focus()));
  const row = { who: called(me().name, me().email), snippet: '', when: '', sent: true, glyph: 'pencil' as const, way: t('reading.beingWritten') };
  return sheet(path, ThreadMessage(row, { address: t('newEmail.beginsThread'), when: '', body: area, flush: true }));
}

/** What follows what becomes of a new email that is leaving: its draft again, or the thread it began, open where it stands. */
const leavesOf = (step: string): NewEmailLeaves => ({
  undone: () => ((takenBack = true), showPage()),
  left: (begun) => showAt(whereBegun(step, begun?.threadId)),
  refused: () => showPage(),
});

/**
 * Sorting a new email that is leaving: it leaves first, at once, then the thread it began is put in the step picked (decision 0067).
 * Where the server was first to hand it over, the thread is not known here: it is found where it began.
 */
const sortedAs = (leaving: NewEmail) => guard(async (to: string): Promise<void> => {
  let begun: NewEmailLeft | null = null;
  const moved = async (left: NewEmailLeft | null): Promise<void> => void ((begun = left) && (await run(markEmail, left.emailId, to)));
  await leaveNow({ undone: () => {}, left: (left) => void moved(left).then(() => (toast(t('composer.marked', { label: nameOfStep(to) })), showAt(whereBegun(begun ? to : leaving.step, begun?.threadId)))), refused: () => showPage() });
});

/** The new email that is leaving: its row counts, and the path sorts the thread it begins. */
const leavingSheet = (leaving: NewEmail, files: number): HTMLElement => sheet(pathFrom(leaving.step, sortedAs(leaving)), newEmailLeavingRow(leaving, leavesOf(leaving.step), files));

/** With no mailbox to write from, the page says so, and where one is connected. */
const noMailbox = (): HTMLElement => EmptyState(t('newEmail.noMailbox'), { icon: 'plug', title: t('newEmail.title'), action: Link(t('nav.mailboxes'), '#/mailboxes') });

/** The page of the new email: the one the member is writing, or sent and still leaving; else an empty one, for a thread that begins in the step asked for. */
export const newEmailPage = guard(async (stepAsked: string | null): Promise<void> => {
  const [{ newEmail: mine, files }, mailboxes] = await Promise.all([readNewEmail(), readMailboxes()]);
  if (!mailboxes.length) return shell(noMailbox());
  if (mine?.mode === 'leaving') return shell(leavingSheet(mine, files.length));
  shell(writing(mine, files, mailboxes, isStep(stepAsked) ? stepAsked : (mine?.step ?? FIRST_STEP)));
});
