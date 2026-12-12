// SendNewEmailNow — who sent a new email has it leave at once, without waiting for its time: the
// mailbox sends it within the call, as DeliverNewEmail has it do when the time is up (hand-over.ts),
// and what the mailbox refuses is told to them. Refused, it is their draft again (decisions 0060, 0072).
import { mayDecideOf, OF_A_NEW_EMAIL } from '../replying/computations/leaving.ts';
import { handOver, leavingOfNew } from './hand-over.ts';
import { operation } from '../operation.ts';
import { Refusal, accepted } from '../refusal.ts';
import type { Actor } from '../world.ts';

export const sendNewEmailNow = operation({
  name: 'SendNewEmailNow',
  transactionPolicy: 'within_call',
  call: async (world, actor: Actor, id: unknown): Promise<{ emailId: number; threadId: number }> => {
    // One of another member, or of another organisation, is none of theirs: it is not leaving, as far as they are told.
    const handed = await handOver(world, id, (kept) => void accepted(mayDecideOf(leavingOfNew(kept?.org_id === actor.organization.id && kept.user_id === actor.member.id ? kept : undefined), actor.member.id, OF_A_NEW_EMAIL)));
    if (!handed.left) throw new Refusal(handed.kind, handed.problem, handed.detail ? { detail: handed.detail } : {});
    return { emailId: handed.emailId, threadId: handed.threadId };
  },
});
