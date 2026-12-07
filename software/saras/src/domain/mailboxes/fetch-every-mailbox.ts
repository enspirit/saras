// FetchEveryMailbox — on the server's clock, the software fetches every mailbox that watches a
// folder, one after the other: each as FetchMailbox does (fetch-mailbox.ts), a failure of one
// logged and the others fetched all the same.
import { operation } from '../operation.ts';

export const fetchEveryMailbox = operation({
  name: 'FetchEveryMailbox',
  transactionPolicy: 'within_call',
  call: ({ fetching }): Promise<void> => fetching.syncAll(),
});
