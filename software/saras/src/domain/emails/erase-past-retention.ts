// ErasePastRetention — the backend erases the content of emails older than the retention period.
import { operation } from '../operation.ts';
import { eraseContentOlderThan } from './state/emails.ts';

/** The number of emails whose text was erased. */
export const erasePastRetention = operation({
  name: 'ErasePastRetention',
  call: async ({ db, config }): Promise<number> => {
    const { retentionDays } = config;
    return retentionDays ? eraseContentOlderThan(db, Number(retentionDays)) : 0;
  },
});
