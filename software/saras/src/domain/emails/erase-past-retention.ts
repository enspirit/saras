// ErasePastRetention — the backend erases the content of emails older than the retention period,
// and the files that waited that long for a reply nobody sent (decision 0073).
import { operation } from '../operation.ts';
import { eraseContentOlderThan } from './state/emails.ts';
import { dropFilesOlderThan } from './state/files-to-send.ts';

/** The number of emails whose text was erased. */
export const erasePastRetention = operation({
  name: 'ErasePastRetention',
  call: async ({ db, config }): Promise<number> => {
    const { retentionDays } = config;
    if (!retentionDays) return 0;
    await dropFilesOlderThan(db, Number(retentionDays));
    return eraseContentOlderThan(db, Number(retentionDays));
  },
});
