// ProposeReply — a reply to an email, written outside saras, by an AI agent say, is put forward as a proposal: like those the AI of saras
// writes, a member reads it, changes it, sends it or discards it. Nothing leaves. It takes the place of the one before; what a member is
// writing is theirs, and left as it is.
import type { Proposal } from '../../../shared/reply.ts';
import { sanitizeHtml, textToHtml } from '../../tooling/html.ts';
import { emailFor } from '../emails/state/emails.ts';
import { isLeaving } from '../emails/state/leaving-replies.ts';
import { hasDraft, keepProposal } from '../emails/state/proposals.ts';
import { operation } from '../operation.ts';
import { Refusal, accepted } from '../refusal.ts';
import type { Actor } from '../world.ts';
import { contentIsKept, mayKeepAsDraft } from './computations/replying.ts';

export const proposeReply = operation({
  name: 'ProposeReply',
  call: async ({ db }, actor: Actor, emailId: number, text: string): Promise<Proposal> => {
    const email = await emailFor(db, actor, emailId);
    const html = sanitizeHtml(textToHtml(text));
    accepted(mayKeepAsDraft({ status: email.status, leaving: await isLeaving(db, email.id), html }));
    if (await hasDraft(db, email.id)) throw new Refusal('conflict', 'reply.draftWaiting');
    accepted(contentIsKept(email.body_text));
    // Who wrote it is told where the model is: the agent, by the name of its key.
    const proposal = { action: 'prompt', promptId: null, model: actor.key?.name ?? (actor.member.name || actor.member.email), html } as const;
    return { id: await keepProposal(db, { emailId: email.id, ...proposal }), ...proposal };
  },
});
