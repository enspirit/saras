// ProposeDelegatedReply — an AI agent proposes a reply to a conversation of its board: a proposal like those the AI of saras writes, to the
// newest email received, which a member reads, changes, sends or discards. Nothing leaves. It takes the place of the one before; what a
// member is writing is theirs, and left as it is.
import { sanitizeHtml, textToHtml } from '../../tooling/html.ts';
import { emailFor } from '../emails/state/emails.ts';
import { isLeaving } from '../emails/state/leaving-replies.ts';
import { keepProposal } from '../emails/state/proposals.ts';
import { operation } from '../operation.ts';
import { Refusal, accepted } from '../refusal.ts';
import { contentIsKept, mayKeepAsDraft } from '../replying/computations/replying.ts';
import type { Delegate } from './state/board-keys.ts';
import { conversationWithin } from './within-board.ts';

export const proposeDelegatedReply = operation({
  name: 'ProposeDelegatedReply',
  call: async ({ db }, delegate: Delegate, id: number, text: string): Promise<{ emailId: number }> => {
    const { emailId, status, replyMode } = await conversationWithin(db, delegate, id);
    const html = sanitizeHtml(textToHtml(text));
    accepted(mayKeepAsDraft({ status, leaving: await isLeaving(db, emailId), html }));
    if (replyMode === 'draft') throw new Refusal('conflict', 'boardKeys.draftWaiting');
    accepted(contentIsKept((await emailFor(db, delegate.actor, emailId)).body_text));
    await keepProposal(db, { emailId, action: 'prompt', promptId: null, model: delegate.key.name, html });
    return { emailId };
  },
});
