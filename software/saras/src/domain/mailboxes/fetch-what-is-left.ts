// FetchWhatIsLeft — the software fetches again every mailbox of which something is left to come,
// once its host may be asked: each as FetchMailbox does (fetch-mailbox.ts), fifty emails more,
// until the days chosen for the mailbox are all brought (decision 0061). A failure of one is
// logged and the others fetched all the same.
import { operation } from '../operation.ts';

export const fetchWhatIsLeft = operation({
  name: 'FetchWhatIsLeft',
  transactionPolicy: 'within_call',
  call: ({ fetching }): Promise<void> => fetching.syncLeft(),
});
