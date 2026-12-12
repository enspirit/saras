// DeliverDueNewEmails — on the server's clock, the software hands over every new email whose time
// is up, one after the other, each as DeliverNewEmail does (hand-over.ts): what a server that took
// one and stopped before its time left behind. One that another server is handing over, or that
// was taken back meanwhile, is passed; a failure of one is logged and the others are handed all the same.
import { operation } from '../operation.ts';
import { handEachDue } from '../replying/handing-over.ts';
import { handOver } from './hand-over.ts';

export const deliverDueNewEmails = operation({
  name: 'DeliverDueNewEmails',
  transactionPolicy: 'within_call',
  call: (world): Promise<void> => handEachDue(world, 'newEmails', (id) => handOver(world, id, () => undefined)),
});
