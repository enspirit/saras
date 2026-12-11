// SendNewEmailNow — who sent a new email has it leave at once, without waiting for its time: the
// mailbox sends it within the call, as DeliverNewEmail has it do when the time is up (hand-over.ts),
// and what the mailbox refuses is told to them. Refused, it is their draft again (decisions 0060, 0071).
import { mayDecideOf } from './computations/composing.ts';
import { handOver } from './hand-over.ts';
import { newEmailOf } from './state/new-emails.ts';
import type { NewEmailRow } from '../model/new-email.ts';
import { operation } from '../operation.ts';
import { Refusal, accepted } from '../refusal.ts';
import type { Actor } from '../world.ts';

const decided = (kept: NewEmailRow | undefined): void => void accepted(mayDecideOf(kept && { leaving: kept.mode === 'leaving', handed: Boolean(kept.handed_at) }));

export const sendNewEmailNow = operation({
  name: 'SendNewEmailNow',
  transactionPolicy: 'within_call',
  call: async (world, actor: Actor): Promise<{ emailId: number; threadId: number }> => {
    const mine = await world.db.transaction((tx) => newEmailOf(tx, actor));
    decided(mine);
    const handed = await handOver(world, mine!.id, decided);
    if (!handed.left) throw new Refusal(handed.kind, handed.problem, handed.detail ? { detail: handed.detail } : {});
    return { emailId: handed.emailId, threadId: handed.threadId };
  },
});
