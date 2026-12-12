// DeliverDueReplies — on the server's clock, the software hands over every reply whose time is up,
// one after the other, each as DeliverReply does (hand-over.ts): what a server that took a reply
// and stopped before its time left behind. One that another server is handing over, or that was
// taken back meanwhile, is passed; a failure of one is logged and the others are handed all the same.
import { operation } from '../operation.ts';
import { handEachDue } from './handing-over.ts';
import { handOver } from './hand-over.ts';

export const deliverDueReplies = operation({
  name: 'DeliverDueReplies',
  transactionPolicy: 'within_call',
  call: (world): Promise<void> => handEachDue(world, 'replies', (email) => handOver(world, email, () => undefined)),
});
