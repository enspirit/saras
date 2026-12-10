// SendReplyNow — who sent a reply has it leave at once, without waiting for its time: the mailbox
// sends it within the call, as DeliverReply has it do when the time is up (hand-over.ts), and what
// the mailbox refuses is told to them. Refused, the reply is a draft again (decision 0060).
import { mayDecideOf } from './computations/leaving.ts';
import { Refusal, accepted } from '../refusal.ts';
import { emailFor } from '../emails/state/emails.ts';
import { operation } from '../operation.ts';
import type { Actor } from '../world.ts';
import { handOver } from './hand-over.ts';

export const sendReplyNow = operation({
  name: 'SendReplyNow',
  transactionPolicy: 'within_call',
  call: async (world, actor: Actor, emailId: unknown): Promise<{ wasEdited: boolean }> => {
    // An email one may not see is not found, before anything is said of its reply.
    const row = await world.db.transaction((tx) => emailFor(tx, actor, emailId));
    const handed = await handOver(world, row.id, (leaving) => void accepted(mayDecideOf(leaving && { sentBy: leaving.user_id, handed: Boolean(leaving.handed_at) }, actor.member.id)));
    if (!handed.left) throw new Refusal(handed.kind, handed.problem, handed.detail ? { detail: handed.detail } : {});
    return { wasEdited: handed.wasEdited };
  },
});
