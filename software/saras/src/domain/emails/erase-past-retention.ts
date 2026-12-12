// ErasePastRetention — the backend erases the content of emails older than the retention period,
// the new emails nobody wrote in for that long (decision 0072), and the files that waited that long for a reply or
// a new email nobody sent (decision 0073).
import { dropDraftsOlderThan } from '../composing/state/new-emails.ts';
import { operation } from '../operation.ts';
import { eraseContentOlderThan } from './state/emails.ts';
import { dropFilesOlderThan } from './state/files-to-send.ts';

/** The number of emails whose text was erased. */
export const erasePastRetention = operation({
  name: 'ErasePastRetention',
  call: async ({ db, config }): Promise<number> => {
    const { retentionDays } = config;
    if (!retentionDays) return 0;
    // The drafts first: the files of one that went have nothing to wait for.
    await dropDraftsOlderThan(db, Number(retentionDays));
    await dropFilesOlderThan(db, Number(retentionDays));
    return eraseContentOlderThan(db, Number(retentionDays));
  },
});
