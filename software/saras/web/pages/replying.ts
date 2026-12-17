// Replying to an email. The member writes whatever they want in the one editor — a full reply,
// a few notes, instructions — then, if they wish, asks the AI for help; then sends the reply,
// which nothing confirms: it leaves a moment later, and is taken back until then (reply-leaving.ts).
// Until then what is written is kept as a draft by itself, which waits here to be finished and sent.

import type { EmailWithItsReply } from '../../shared/email.ts';
import type { Prompt } from '../../shared/prompt.ts';
import type { Reply } from '../../shared/reply.ts';
import { attachFileToReply, removeFileFromReply, sendReply } from '../api/replying.ts';
import { t } from '../i18n.ts';
import { route } from '../navigation.ts';
import { ActionButton } from './actions.ts';
import { filesAttached } from './files-attached.ts';
import { keepDraft } from './keeping-a-draft.ts';
import type { DraftKeeper, Dropped } from './keeping-a-draft.ts';
import { replyHelp } from './asking-the-ai.ts';
import { blanksOf, draftOf, replyToHandOver, resumeDraft, showProposal, startReply, syncReply } from './reply-in-progress.ts';
import { readyReplies } from './ready-replies.ts';
import type { ReplyInProgress } from './reply-in-progress.ts';
import { addressing } from './reply-recipients.ts';
import { Notice } from '../ui/atoms/notice.ts';
import type { Child } from '../ui/dom.ts';
import type { AttachedFilesHandle } from '../ui/molecules/attached-files.ts';
import { Block } from '../ui/molecules/field.ts';
import { ReplyArea } from '../ui/organisms/reply-area.ts';
import { run } from '../operation.ts';

/** What the surroundings of the thread do about a reply: once it was sent, each time who wrote what waits for the email changed, and once it was discarded. */
export interface Follows {
  sent: () => void;
  kept: () => void;
  dropped: Dropped;
}

/**
 * SendReply. Nothing is asked first: the reply is leaving for a moment, during which its row of the thread takes it back (decision 0060).
 * Its draft is no longer kept meanwhile: a draft kept after the reply was sent would be refused.
 */
async function send(reply: ReplyInProgress, keeper: DraftKeeper, sent: Follows['sent']): Promise<void> {
  await keeper.settle();
  try {
    await run(sendReply, reply.email.id, replyToHandOver(reply));
  } catch (e) {
    keeper.resume();
    throw e;
  }
  sent();
}

/** Sending leaves the thread where it stands: the buttons of the thread say where it goes. */
const sendButton = (reply: ReplyInProgress, keeper: DraftKeeper, sent: Follows['sent']): HTMLButtonElement =>
  ActionButton(t('composer.send'), t('composer.sending'), () => send(reply, keeper, sent), { variant: 'primary', icon: 'send' });

/** The email whose reply was just taken back: its reply area says so as it opens, once. */
let takenBack: number | null = null;
export const tookBack = (emailId: number): void => void (takenBack = emailId);

/**
 * What to know before writing: what to try at the end of the getting-started path, said once; that the reply was taken back and nothing was sent;
 * and why a reply that was sent did not leave, which the draft it is again keeps until it is written again.
 */
function replyNotices(email: EmailWithItsReply, draft: Reply | null): Child {
  const undone = takenBack === email.id;
  takenBack = null;
  return [
    route().query.has('welcome') && Block(Notice('info', email.proposal ? t('welcome.tryPrepared') : t('welcome.tryIt'))),
    undone && Block(Notice('info', t('composer.takenBack'))),
    draft?.notSent && Block(Notice('warn', t('composer.notSent', { reason: t(`server.${draft.notSent}`) }))),
  ];
}

/**
 * Puts the member in the editor once the reply area is on the page: an editor that is not shown yet takes no focus.
 * Not where a finger points: there the focus raises a keyboard over the email, before it was read.
 */
function enterEditor(reply: ReplyInProgress): void {
  if (!matchMedia('(pointer: coarse)').matches) requestAnimationFrame(() => reply.editor.focus());
}

/**
 * Fills the reply as it opens: with the draft kept for the email, else with the proposal prepared for it, when there is one.
 * A reply to all goes to everyone the email went to, unless a draft says to whom already.
 */
function fill(reply: ReplyInProgress, draft: Reply | null, toAll: boolean): void {
  if (!draft && toAll) reply.cc.setValues(reply.email.recipientsAll.cc);
  if (draft) resumeDraft(reply, draft);
  else if (reply.email.proposal) showProposal(reply, reply.email.proposal, null);
  else syncReply(reply);
}

/** The files that wait to be sent with the reply, which it counts from then on: attached and taken away for its email. */
function filesOf(reply: ReplyInProgress): AttachedFilesHandle {
  const { id, filesToSend } = reply.email;
  const files = filesAttached(filesToSend, { attach: (file) => run(attachFileToReply, id, file), remove: (fileId) => run(removeFileFromReply, id, fileId), changed: () => reply.changed() });
  reply.files = files.count;
  return files;
}

/** A reply being written, for the thread to show as a row: its reply area, and what the head of the row holds. */
export interface Written {
  area: HTMLElement;
  /** Reply or Reply all; none when the email went to nobody else. */
  choice: Child;
}

/** A reply begun, with the ready replies of the organisation in the tool bar of its editor, when it has some. */
function begun(email: EmailWithItsReply, prompts: Prompt[]): ReturnType<typeof startReply> {
  const reply = startReply(email);
  const tool = readyReplies(prompts, blanksOf(reply), email.suggestedPromptId);
  if (tool) reply.editor.addTool(tool);
  return reply;
}

/**
 * The reply area of an email, with the member in its editor: the page of the row the thread shows under that email (thread-rows.ts).
 * It opens on the draft kept for the email, else on the proposal prepared for it, and keeps what is written as a draft from then on;
 * `toAll`, it opens addressed to everyone the email went to.
 */
export function replyArea(email: EmailWithItsReply, prompts: Prompt[], follows: Follows, toAll = false): Written {
  const reply = begun(email, prompts);
  const draft = draftOf(email);
  fill(reply, draft, toAll);
  const { lines, choice } = addressing(reply);
  const files = filesOf(reply);
  const keeper = keepDraft(reply, draft, follows.kept, follows.dropped);
  const area = ReplyArea({
    label: t('composer.title'),
    notice: replyNotices(email, draft),
    recipients: lines,
    write: reply.editor.element,
    files: files.element,
    help: replyHelp(reply, prompts), helpLabel: t('composer.help'),
    actions: [sendButton(reply, keeper, follows.sent), files.button, reply.caution, keeper.status],
    aside: keeper.discard,
  });
  enterEditor(reply);
  return { area, choice };
}
