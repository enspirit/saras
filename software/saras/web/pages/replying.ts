// Replying to an email. The member writes whatever they want in the one editor — a full reply,
// a few notes, instructions — then, if they wish, asks the AI for help; then sends the reply.
// Until then what is written is kept as a draft by itself, which waits here to be finished and sent.

import type { EmailWithItsReply } from '../../shared/email.ts';
import type { Prompt } from '../../shared/prompt.ts';
import type { Reply } from '../../shared/reply.ts';
import { sendReply } from '../api/replying.ts';
import type { ReplyToHandOver } from '../api/replying.ts';
import { t } from '../i18n.ts';
import { route } from '../navigation.ts';
import { ActionButton } from './actions.ts';
import { keepDraft } from './keeping-a-draft.ts';
import type { DraftKeeper, Dropped } from './keeping-a-draft.ts';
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
import { ReplyArea } from '../ui/organisms/reply-area.ts';

/** What the surroundings of the thread do about a reply: once it left, each time who wrote what waits for the email changed, and once it was discarded. */
export interface Follows {
  sent: (message: string) => void;
  kept: () => void;
  dropped: Dropped;
}

/** The last thing seen before an email leaves: who it goes to, in the interface's own dialog. */
function confirmSending(email: EmailWithItsReply, reply: ReplyToHandOver): Promise<boolean> {
  const facts: [string, Child][] = [[t('reply.from'), email.mailbox], [t('composer.to'), reply.to.join(', ')]];
  if (reply.cc.length) facts.push([t('composer.cc'), reply.cc.join(', ')]);
  return confirmDialog({ title: t('composer.confirmSendTitle'), text: [Facts(facts), Text({ muted: true, small: true }, t('composer.confirmSendText'))], confirmLabel: t('composer.send'), cancelLabel: t('common.cancel') });
}

/** SendReply, once the member confirmed to whom. Its draft is no longer kept meanwhile: a draft kept after the reply left would wait beside it. */
async function send(reply: ReplyInProgress, keeper: DraftKeeper, sent: Follows['sent']): Promise<void> {
  const written = replyToHandOver(reply);
  if (!(await confirmSending(reply.email, written))) return;
  await keeper.settle();
  try {
    await sendReply(reply.email.id, written);
  } catch (e) {
    keeper.resume();
    throw e;
  }
  sent(t('composer.sent'));
}

/** Sending leaves the thread where it stands: the buttons of the thread say where it goes. */
const sendButton = (reply: ReplyInProgress, keeper: DraftKeeper, sent: Follows['sent']): HTMLButtonElement =>
  ActionButton(t('composer.send'), t('composer.sending'), () => send(reply, keeper, sent), { variant: 'primary', icon: 'send' });

/** What to know before writing: what to try at the end of the getting-started path, said once. */
const replyNotices = (email: EmailWithItsReply): Child => route().query.has('welcome') && Block(Notice('info', email.proposal ? t('welcome.tryPrepared') : t('welcome.tryIt')));

/** The recipients, and replying to all when the email had others in copy: ticked when the reply goes to them all already. */
function recipients(reply: ReplyInProgress): Child {
  const { recipientsAll } = reply.email;
  const toAll = recipientsAll.cc.every((address) => reply.cc.getValues().includes(address));
  const replyAll = Checkbox({ checked: toAll, onchange: () => (reply.cc.setValues(replyAll.checked ? recipientsAll.cc : []), reply.changed()) });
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
 * Fills the reply as it opens: with the draft kept for the email, else with the proposal prepared for it, when there is one.
 * A reply to all goes to everyone the email went to, unless a draft says to whom already.
 */
function fill(reply: ReplyInProgress, draft: Reply | null, toAll: boolean): void {
  if (!draft && toAll) reply.cc.setValues(reply.email.recipientsAll.cc);
  if (draft) resumeDraft(reply, draft);
  else if (reply.email.proposal) showProposal(reply, reply.email.proposal, null);
  else syncReply(reply);
}

/**
 * The reply area of an email, with the member in its editor: the page of the row the thread shows under that email (thread-rows.ts).
 * It opens on the draft kept for the email, else on the proposal prepared for it, and keeps what is written as a draft from then on;
 * `toAll`, it opens addressed to everyone the email went to.
 */
export function replyArea(email: EmailWithItsReply, prompts: Prompt[], follows: Follows, toAll = false): HTMLElement {
  const reply = startReply(email);
  const draft = draftOf(email);
  fill(reply, draft, toAll);
  const keeper = keepDraft(reply, draft, follows.kept, follows.dropped);
  const area = ReplyArea({
    label: t('composer.title'),
    notice: replyNotices(email),
    recipients: recipients(reply),
    write: reply.editor.element,
    help: replyHelp(reply, prompts),
    actions: [sendButton(reply, keeper, follows.sent), reply.caution, keeper.status],
    aside: keeper.discard,
  });
  enterEditor(reply);
  return area;
}
