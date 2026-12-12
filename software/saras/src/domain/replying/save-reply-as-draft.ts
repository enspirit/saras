// SaveReplyAsDraft — the reply a member is writing is kept in saras as it stands, to finish and send
// it from saras later: the reply area asks for it by itself as the member writes (decision 0053).
// Nothing reaches the mailbox, and the thread stands where it stood. An email has one draft: saving
// again replaces it (decision 0045).
import { handOverRecord, mayKeepAsDraft } from './computations/replying.ts';
import { accepted } from '../refusal.ts';
import type { ReplyRequest } from '../model/reply.ts';
import { emailFor } from '../emails/state/emails.ts';
import { filesToSend } from '../emails/state/files-to-send.ts';
import { isLeaving } from '../emails/state/leaving-replies.ts';
import { proposalOf, putForward, recordReply, whatWaits } from '../emails/state/proposals.ts';
import { operation } from '../operation.ts';
import type { Actor } from '../world.ts';
import { writtenSoFar } from './proposal.ts';

export const saveReplyAsDraft = operation({
  name: 'SaveReplyAsDraft',
  call: async ({ db }, actor: Actor, request: ReplyRequest): Promise<{ wasEdited: boolean }> => {
    const html = writtenSoFar(request.html);
    const { to, cc, bcc } = request;
    const row = await emailFor(db, actor, request.emailId);
    const files = (await filesToSend(db, await whatWaits(db, row.id))).length > 0;
    accepted(mayKeepAsDraft({ status: row.status, leaving: await isLeaving(db, row.id), html, files }));
    const proposal = request.proposalId ? await proposalOf(db, row.id, request.proposalId) : undefined;
    // A proposal that was set aside is taken up again by the draft that names it.
    if (proposal) await putForward(db, proposal.id);
    const record = handOverRecord(html, proposal);
    await recordReply(db, { emailId: row.id, memberId: actor.member.id, mode: 'draft', to, cc, bcc, html, ...record });
    return { wasEdited: record.edited };
  },
});
