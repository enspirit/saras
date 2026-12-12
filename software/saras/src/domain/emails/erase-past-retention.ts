// ErasePastRetention — the backend erases the content of emails older than the retention period,
// and the new emails nobody wrote in for that long (decision 0072). The files that waited for a draft that goes, go with it (decision 0073).
import { dropDraftsOlderThan } from './state/new-emails.ts';
import { operation } from '../operation.ts';
import { eraseContentOlderThan } from './state/emails.ts';

/** The number of emails whose text was erased. */
export const erasePastRetention = operation({
  name: 'ErasePastRetention',
  call: async ({ db, config }): Promise<number> => {
    const { retentionDays } = config;
    if (!retentionDays) return 0;
    // The files that waited for a draft go with it: they are held by it.
    await dropDraftsOlderThan(db, Number(retentionDays));
    return eraseContentOlderThan(db, Number(retentionDays));
  },
});
