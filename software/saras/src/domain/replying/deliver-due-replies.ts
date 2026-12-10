// DeliverDueReplies — on the server's clock, the software hands over every reply whose time is up,
// one after the other, each as DeliverReply does (hand-over.ts): what a server that took a reply
// and stopped before its time left behind. One that another server is handing over, or that was
// taken back meanwhile, is passed; a failure of one is logged and the others are handed all the same.
import { errorMessage } from '../../tooling/errors.ts';
import { log } from '../../tooling/log.ts';
import { emailsWithReplyDue } from '../emails/state/leaving-replies.ts';
import { operation } from '../operation.ts';
import { Refusal } from '../refusal.ts';
import type { Untransacted } from '../world.ts';
import { handOver } from './hand-over.ts';

/** How many are handed in one turn of the clock: the next turn takes the rest. */
const AT_ONCE = 50;

const passed = (email: number) => (e: unknown): void => {
  if (!(e instanceof Refusal)) log.error('reply not delivered', { email, error: errorMessage(e) });
};

async function deliverDue(world: Untransacted): Promise<void> {
  const due = await world.db.transaction((tx) => emailsWithReplyDue(tx, AT_ONCE));
  for (const email of due) {
    const handed = await handOver(world, email, () => undefined).catch(passed(email));
    if (handed) log.info('reply delivered', { email, left: handed.left, problem: handed.left ? undefined : handed.problem });
  }
}

export const deliverDueReplies = operation({
  name: 'DeliverDueReplies',
  transactionPolicy: 'within_call',
  call: (world): Promise<void> => deliverDue(world),
});
