// SaveReplyAsDraft — a member keeps their reply in saras as it stands, to finish and send it from
// saras later. Nothing reaches the mailbox, and the thread stands where it stood. An email has one
// draft: saving again replaces it (decision 0045).
import { handOverRecord, mayHandOver } from './computations/replying.ts';
import { accepted } from '../refusal.ts';
import type { ReplyRequest } from '../model/reply.ts';
import { emailFor } from '../emails/state/emails.ts';
import { proposalOf, recordReply } from '../emails/state/proposals.ts';
import { operation } from '../operation.ts';
import type { Actor } from '../world.ts';
import { writtenSoFar } from './proposal.ts';

export const saveReplyAsDraft = operation({
  name: 'SaveReplyAsDraft',
  call: async ({ db }, actor: Actor, request: ReplyRequest): Promise<{ wasEdited: boolean }> => {
    const html = writtenSoFar(request.html);
    const { to, cc } = request;
    const row = await emailFor(db, actor, request.emailId);
    // What is kept is what could be sent as it is: the draft is refused what a reply would be.
    accepted(mayHandOver({ status: row.status, inFlight: false, html, to, cc }));
    const proposal = request.proposalId ? await proposalOf(db, row.id, request.proposalId) : undefined;
    const record = handOverRecord(html, proposal, request.changeReason);
    await recordReply(db, { emailId: row.id, memberId: actor.member.id, mode: 'draft', to, cc, html, ...record });
    return { wasEdited: record.edited };
  },
});
