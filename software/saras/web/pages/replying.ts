// Replying to an email. The member writes whatever they want in the one editor — a full reply,
// a few notes, instructions — then, if they wish, asks the AI for help; then sends the reply,
// or saves it as a draft, which waits here to be finished and sent.

import type { EmailWithItsReply } from '../../shared/email.ts';
import type { Prompt } from '../../shared/prompt.ts';
import { saveReplyAsDraft, sendReply } from '../api/replying.ts';
import type { ReplyToHandOver } from '../api/replying.ts';
import { t } from '../i18n.ts';
import { fmtWhen } from '../i18n/dates.ts';
import { route } from '../navigation.ts';
import { ActionButton } from './actions.ts';
import { called } from './people.ts';
import { replyHelp } from './asking-the-ai.ts';
import { draftOf, replyToHandOver, resumeDraft, showProposal, startReply, syncReply } from './reply-in-progress.ts';
import type { ReplyInProgress } from './reply-in-progress.ts';
import { Checkbox } from '../ui/atoms/input.ts';
import { Notice } from '../ui/atoms/notice.ts';
import { Text } from '../ui/atoms/text.ts';
import type { Child } from '../ui/dom.ts';
import { confirmDialog } from '../ui/molecules/dialog.ts';
import { Facts } from '../ui/molecules/facts.ts';
import { Block, CheckField } from '../ui/molecules/field.ts';
import { ReplyDock } from '../ui/organisms/reply-dock.ts';
import { me } from '../session.ts';

/** After the reply left: says so, and goes back to the list. */
type Done = (message: string) => void;

/** The last thing seen before an email leaves: who it goes to, in the interface's own dialog. */
function confirmSending(email: EmailWithItsReply, reply: ReplyToHandOver): Promise<boolean> {
  const facts: [string, Child][] = [[t('reply.from'), email.mailbox], [t('composer.to'), reply.to.join(', ')]];
  if (reply.cc.length) facts.push([t('composer.cc'), reply.cc.join(', ')]);
  return confirmDialog({ title: t('composer.confirmSendTitle'), text: [Facts(facts), Text({ muted: true, small: true }, t('composer.confirmSendText'))], confirmLabel: t('composer.send'), cancelLabel: t('common.cancel') });
}

/** SendReply, once the member confirmed to whom. */
async function send(reply: ReplyInProgress, done: Done): Promise<void> {
  const written = replyToHandOver(reply);
  if (!(await confirmSending(reply.email, written))) return;
  await sendReply(reply.email.id, written);
  done(t('composer.sent'));
}

/** Sending leaves the thread where it stands: the buttons of the thread say where it goes. */
const sendButton = (reply: ReplyInProgress, done: Done): HTMLButtonElement => ActionButton(t('composer.send'), t('composer.sending'), () => send(reply, done), { variant: 'primary', icon: 'send' });

/** SaveReplyAsDraft: nothing is sent, the reply waits here, where it is found again as it was left. */
const saveAsDraftButton = (reply: ReplyInProgress, done: Done): HTMLButtonElement => ActionButton(t('composer.saveDraft'), t('composer.savingDraft'), async () => {
  await saveReplyAsDraft(reply.email.id, replyToHandOver(reply));
  done(t('composer.draftSaved'));
}, { title: t('composer.saveDraftTitle') });

/** The draft the reply area opens on says that it is one, when it was saved and, in a shared mailbox, by whom. */
function draftNotice(email: EmailWithItsReply): Child {
  const draft = draftOf(email);
  if (!draft) return null;
  const [when, theirs] = [fmtWhen(draft.sentAt), draft.by !== null && draft.by !== me().email];
  return Block(Notice('info', theirs ? t('composer.draftKeptBy', { when, user: called(draft.byName, draft.by!) }) : t('composer.draftKept', { when })));
}

/** What to know before writing: what to try at the end of the getting-started path. */
const replyNotices = (email: EmailWithItsReply): Child => [
  draftNotice(email),
  // Arriving from the getting-started path: say what to try, once.
  route().query.has('welcome') && Block(Notice('info', email.proposal ? t('welcome.tryPrepared') : t('welcome.tryIt'))),
];

/** The recipients, and replying to all when the email had others in copy. */
function recipients(reply: ReplyInProgress): Child {
  const { recipientsAll } = reply.email;
  const replyAll = Checkbox({ onchange: () => reply.cc.setValues(replyAll.checked ? recipientsAll.cc : []) });
  return [reply.to.element, reply.cc.element, recipientsAll.cc.length > 0 && CheckField(t('composer.replyAll'), replyAll)];
}

/**
 * Puts the member in the editor once the reply area is on the page: an editor that is not shown yet takes no focus.
 * Not where a finger points: there the focus raises a keyboard over the email, before it was read.
 */
function enterEditor(reply: ReplyInProgress): void {
  if (!matchMedia('(pointer: coarse)').matches) requestAnimationFrame(() => reply.editor.focus());
}

/**
 * The reply area, docked under the email, with the member in its editor. It opens on the draft kept for the email, else on the
 * proposal prepared for it, when there is one; `above` is said before its own notices.
 */
export function replyArea(email: EmailWithItsReply, prompts: Prompt[], done: Done, above?: Child): HTMLElement {
  const reply = startReply(email);
  const dock = ReplyDock({
    label: t('composer.title'),
    notice: [above, replyNotices(email)],
    recipients: recipients(reply),
    write: [reply.editor.element, reply.reasonField],
    help: replyHelp(reply, prompts),
    actions: [sendButton(reply, done), saveAsDraftButton(reply, done), reply.caution],
  });
  const draft = draftOf(email);
  if (draft) resumeDraft(reply, draft);
  else if (email.proposal) showProposal(reply, email.proposal, null);
  else syncReply(reply);
  enterEditor(reply);
  return dock;
}
