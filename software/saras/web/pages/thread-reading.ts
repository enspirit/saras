// A thread open in the reading pane, after the design of the thread. Its header names the thread
// and carries the buttons that move it; under it, its attributes. Its emails are the rows of one
// sheet (thread-rows.ts), each unfolding in place into the email, the middle of a long thread behind
// its number. The reply area is closed until asked, or a draft of the reader waits (thread-shown.ts):
// Reply, at the end of the sheet or on the row of an email received, opens it as a row of the thread,
// which scrolls as one; sending the reply or discarding it closes it.
// Sent, the reply is leaving for a moment, a row of the thread still (reply-leaving.ts): taken back,
// the reply area opens on it again. Once it left, the reply is the last email of the thread, and the
// one unfolded.
// What the address says of all this is in thread-shown.ts.
// Every board shows a thread with this, as a list or as a kanban: it says where the thread is read
// from (its address there, and whether a reply is written from there), what follows a move and what
// follows a reply. What is unfolded is read once the thread stayed open a second (thread-read.ts).

import type { EmailSummary, EmailWithItsReply } from '../../shared/email.ts';
import { nameThread } from '../api/sorting.ts';
import { run } from '../operation.ts';
import type { TitleEditorOptions } from '../ui/molecules/title-editor.ts';
import type { Prompt } from '../../shared/prompt.ts';
import { readEmail } from '../api/emails.ts';
import { route, smallScreen } from '../navigation.ts';
import { messageOf, notice, notify, undoing } from './actions.ts';
import { attributesOfEmail } from './email-attributes.ts';
import { firstOf } from './merge-offered.ts';
import { mergeChoices } from './merging.ts';
import { decisions } from './reading.ts';
import type { Done } from './reading.ts';
import { leavingOf } from './reply-leaving.ts';
import type { Leaves } from './reply-leaving.ts';
import { replyArea, tookBack } from './replying.ts';
import type { Follows } from './replying.ts';
import { replyRow, resumingAt, sheetOf } from './thread-rows.ts';
import type { OfEmail } from './thread-rows.ts';
import { detailsChoice } from './email-details.ts';
import { forwardBeside, forwardButton, forwardChoice } from './forwarding.ts';
import { ANSWERED, showAt, shownOf, threadRead } from './thread-shown.ts';
import { readInAMoment, unreadButton, unreadChoices } from './thread-read.ts';
import type { ReadFrom, Shown } from './thread-shown.ts';
import { boardHref } from './board-addresses.ts';
import { definitionOfStep, repliesAt } from '../../shared/board-definition.ts';
import { FIRST_STEP, isStep, stepOf } from '../../shared/workflow.ts';
import { t } from '../i18n.ts';
import { session } from '../session.ts';
import { alwaysAfter, rulesBeside, sortedByRule, starterOf } from './sender-of-thread.ts';
import { emailMenu } from './line-dialog.ts';
import { Notice } from '../ui/atoms/notice.ts';
import type { Child } from '../ui/dom.ts';
import { Block } from '../ui/molecules/field.ts';
import { Reading, ThreadTitle } from '../ui/organisms/reading.ts';

/** How the title of a thread is renamed: through its first email, the field starting with the title it has; saved, the thread is shown again with it. */
const renaming = ({ id, subject, title }: EmailSummary, done: Done): Omit<TitleEditorOptions, 'title'> => ({
  value: title ?? subject,
  instead: subject || t('mailbox.noSubject'),
  labels: { rename: t('reading.rename'), save: t('common.save'), cancel: t('common.cancel') },
  onSave: (given) => run(nameThread, id, given).then(() => done(t(given ? 'reading.renamed' : 'reading.subjectAgain')), (e) => { notify(messageOf(e), true); throw e; }),
});

/**
 * The thread's top: its title, which a member may rename, the buttons that move it and, on a wide screen, Mark as unread, on one line; under it, its attributes, given and changed through the latest
 * email it received, and at the end of their bar, when a rule put it where it stands or gave it values, a word of it.
 */
function threadTop(first: EmailSummary, answering: EmailWithItsReply, done: Done, unread: Child): { header: Child; toolbar: Child } {
  const subject = first.title || first.subject || t('mailbox.noSubject');
  const actions = [decisions(answering, done, (to) => alwaysAfter(starterOf(first), answering.status, to)), unread];
  return { header: ThreadTitle({ subject, actions, rename: renaming(first, done) }), toolbar: attributesOfEmail(answering, session.attributes, sortedByRule(answering, done)) };
}

/**
 * The address of the thread in the board of the step it stands in now, on the getting-started path: there a move takes it to another board,
 * and the reader stays with it, to reply to it: where a reply is written, the reply area is open under its latest email.
 */
const threadNow = async (threadId: number, emailId: number): Promise<string> => {
  const { status } = await readEmail(emailId);
  const board = definitionOfStep(stepOf(isStep(status) ? status : FIRST_STEP));
  return `${boardHref(board.origin, '', threadId)}?welcome${repliesAt(board, status) ? `&${ANSWERED}=${emailId}` : ''}`;
};

/** Follows the thread to the board of its step, on the getting-started path. */
const showThreadNow = async (threadId: number, emailId: number): Promise<void> => showAt(await threadNow(threadId, emailId));

/** What follows what a member does to a thread, which the list it is read from says: once they moved it with a button of its top, once they replied, and each time who wrote what waits for it changed (a draft kept, or dropped). */
export interface After {
  moved: () => void;
  replied: () => void;
  kept: () => void;
}

/** What a thread to sort says on the getting-started path, while no reply area says what to do first: it is replied to, or sorted (decision 0068). */
const firstWords = ({ latest, answered }: Shown): Child => route().query.has('welcome') && !answered && latest.status === FIRST_STEP && Block(Notice('info', t('welcome.sortIt')));

/**
 * What follows a draft discarded: the reply area is closed. When something was written, a word takes the discard back for a moment:
 * the reply is kept again, and shown again where it was being written.
 */
const droppedIn = (shown: Shown): Follows['dropped'] => (undo) => {
  const written = location.hash;
  const takeBack = (): void => void undo?.().then(() => showAt(written), (e) => notify(messageOf(e), true));
  if (undo) notify(t('composer.draftDiscarded'), false, undoing(takeBack, t('composer.draftUndo')));
  showAt(shown.at({ answered: null }));
};

/**
 * What an email unfolded offers beside Reply: Forward, once it was read whole, then its menu: Mark as unread for the newest received, with what merges the conversation with another, its Details once read whole; a rule for its sender.
 * On a phone, Reply and Forward are the first choices of that menu, which stands alone after the date (decision 0120).
 */
const offeredOf = (threadId: number, shown: Shown, from: ReadFrom, moved: Done): OfEmail => (e, reply) => {
  const unread = e.id === shown.latest.id ? unreadChoices(shown, from) : [];
  const details = ['bodyText' in e && detailsChoice(e), e.id === shown.latest.id && mergeChoices(threadId, shown, moved)].flat().filter((choice) => choice !== false);
  if (!smallScreen()) return ['bodyText' in e && forwardButton(e, from.forwards), emailMenu(e, moved, unread, details)];
  const replying = reply ? [{ label: reply.label, icon: reply.icon, onPick: reply.onClick }] : [];
  return emailMenu(e, moved, [...replying, ...('bodyText' in e ? forwardChoice(e, from.forwards) : []), ...unread], details);
};

/** What the foot of the thread offers beside Reply: on a phone, Forward; for a thread to sort, the rules of its first email. */
const besideReply = (first: EmailSummary, shown: Shown, from: ReadFrom, moved: Done): Child =>
  [forwardBeside(shown.latest, from.forwards), rulesBeside(first, shown.latest, moved)];

/** The thread a reply just left in: shown next, its last email, which is that reply, is brought into view. */
let repliedIn: number | null = null;

/**
 * The reply being written, as the row the sheet shows under the email it answers; none while the reply area is closed, or where no reply is written: in a step, or from a board, that lets none be;
 * none either for an email whose reply is leaving. Once the reply is sent the reply area is closed, and the thread shown again: the reply is the row that says it is leaving.
 */
function writingOf(shown: Shown, prompts: Prompt[], sent: () => void, kept: () => void): HTMLElement | null {
  const { answered } = shown;
  if (!answered || !shown.replies(answered.status) || leavingOf(answered)) return null;
  const closed = (): void => {
    history.replaceState(null, '', shown.at({ answered: null }));
    sent();
  };
  return replyRow(shown, answered, replyArea(answered, prompts, { sent: closed, kept, dropped: droppedIn(shown) }, shown.toAll));
}

/**
 * What follows what becomes of a reply that is leaving. Taken back, the reply area opens on the draft it is again, and says that nothing was sent.
 * Left, the thread is as one just opened, the latest email unfolded, which is the reply, not the email it answered.
 */
const leavesIn = (threadId: number, shown: Shown, replied: () => void): Leaves => ({
  undone: (email) => {
    tookBack(email.id);
    showAt(resumingAt(email, shown));
  },
  left: () => {
    repliedIn = threadId;
    history.replaceState(null, '', shown.at({ open: null }));
    replied();
  },
});

/**
 * A thread, read from a board: its top and its sheet, with the reply being written when the address names the email it answers.
 * `after` is what follows a move or a reply; on the getting-started path, a move is followed: the reader stays with the first email wherever they put it.
 * Shown again, the thread is scrolled back to where it was, and the reply being written is in view; so is the reply just sent.
 */
export async function threadDetail(threadId: number, opened: number[] | null, prompts: Prompt[], from: ReadFrom, after: After): Promise<Child> {
  const emails = await threadRead(threadId);
  if (!emails.length) return null;
  const shown = await shownOf(emails, opened, from);
  const takingBack = (what: () => void, undo: () => Promise<unknown>) => undoing(() => void undo().then(what, (e) => notify(messageOf(e), true)));
  const then = (what: () => void): Done => (message, undo, noticed) => (notice.show(noticed ?? { said: message, action: undo && takingBack(what, undo) }), what());
  const moved = then(route().query.has('welcome') ? () => void showThreadNow(threadId, shown.latest.id) : after.moved);
  const writing = writingOf(shown, prompts, after.replied, after.kept);
  const { sheet, last } = sheetOf(shown, writing, leavesIn(threadId, shown, after.replied), besideReply(firstOf(emails), shown, from, moved), offeredOf(threadId, shown, from, moved));
  const reveal = writing ?? (repliedIn === threadId ? last : null);
  repliedIn = null;
  readInAMoment(shown, after.kept);
  return Reading({ ...threadTop(firstOf(emails), shown.latest, moved, unreadButton(shown, from)), place: String(threadId), reveal }, firstWords(shown), sheet);
}
