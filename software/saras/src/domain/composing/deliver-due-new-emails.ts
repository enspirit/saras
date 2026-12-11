// DeliverDueNewEmails — on the server's clock, the software hands over every new email whose time
// is up, one after the other, each as DeliverNewEmail does (hand-over.ts): what a server that took
// one and stopped before its time left behind. One that another server is handing over, or that
// was taken back meanwhile, is passed; a failure of one is logged and the others are handed all the same.
import { errorMessage } from '../../tooling/errors.ts';
import { log } from '../../tooling/log.ts';
import { operation } from '../operation.ts';
import { Refusal } from '../refusal.ts';
import type { Untransacted } from '../world.ts';
import { handOver } from './hand-over.ts';
import { newEmailsDue } from './state/new-emails.ts';

/** How many are handed in one turn of the clock: the next turn takes the rest. */
const AT_ONCE = 50;

const passed = (newEmail: number) => (e: unknown): void => {
  if (!(e instanceof Refusal)) log.error('newEmail.failed', { newEmail, error: errorMessage(e) });
};

async function deliverDue(world: Untransacted): Promise<void> {
  const due = await world.db.transaction((tx) => newEmailsDue(tx, AT_ONCE));
  for (const newEmail of due) {
    const handed = await handOver(world, newEmail, () => undefined).catch(passed(newEmail));
    if (handed) log.info('newEmail.delivered', { newEmail, left: handed.left, problem: handed.left ? undefined : handed.problem });
  }
}

export const deliverDueNewEmails = operation({
  name: 'DeliverDueNewEmails',
  transactionPolicy: 'within_call',
  call: (world): Promise<void> => deliverDue(world),
});
