// SendReply — a member sends their reply from the mailbox the email arrived in. Nothing leaves yet:
// the reply is leaving, for the delay of the installation, and the draft of the email becomes it
// (decision 0060). The mailbox is asked nothing here: handing it over is DeliverReply's, or
// SendReplyNow's when who sent it does not wait.
//
//   fetch    the email, and whether a reply to it is leaving
//   decide   may it be sent                                         (pure: mayHandOver)
//   execute  it is recorded as the draft is, then leaves later, with the Message-ID it will carry
import type { ReplyLeaving } from '../../../shared/reply.ts';
import { handOverRecord, mayHandOver } from './computations/replying.ts';
import { newMessageId } from './new-message-id.ts';
import { accepted, Refusal } from '../refusal.ts';
import type { ReplyRequest } from '../model/reply.ts';
import { emailFor } from '../emails/state/emails.ts';
import { isLeaving, leaveLater } from '../emails/state/leaving-replies.ts';
import { proposalOf, recordReply } from '../emails/state/proposals.ts';
import { operation } from '../operation.ts';
import type { Actor } from '../world.ts';
import { writtenSoFar } from './proposal.ts';

export const sendReply = operation({
  name: 'SendReply',
  call: async ({ db, config }, actor: Actor, request: ReplyRequest): Promise<Omit<ReplyLeaving, 'ok'>> => {
    const html = writtenSoFar(request.html);
    const { to, cc, bcc } = request;
    const row = await emailFor(db, actor, request.emailId);
    accepted(mayHandOver({ status: row.status, leaving: await isLeaving(db, row.id), html, to, cc, bcc }));
    const proposal = request.proposalId ? await proposalOf(db, row.id, request.proposalId) : undefined;
    const record = handOverRecord(html, proposal);
    await recordReply(db, { emailId: row.id, memberId: actor.member.id, mode: 'draft', to, cc, bcc, html, ...record });
    // The Message-ID is the reply's own, made once: the email kept for it when it left carries it, and the folder the mailbox keeps it in gives it back as the same.
    const leavesAt = await leaveLater(db, { answers: row.id }, newMessageId(row.account_email), config.sendDelaySeconds);
    if (!leavesAt) throw new Refusal('conflict', 'reply.leaving');
    return { wasEdited: record.edited, leavesAt: leavesAt.toISOString() };
  },
});
