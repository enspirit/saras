// ErasePastRetention — the backend erases the content of emails older than the retention period.
//
//   DomPre   emails older than the retention period, with content
//   DomPost  their text, their HTML, their proposals and the text of their replies are erased
//   ReqPost  the email itself stays, sorted as it was, so that it is not fetched again
//            the reasons given for corrections are kept: they are the member's own words
//   ReqTrig  every hour, and when the server starts, when a retention period is set
import { operation } from '../operation.ts';
import { eraseContentOlderThan } from '../state/emails.ts';

/** The number of emails whose text was erased. */
export const erasePastRetention = operation({
  name: 'ErasePastRetention',
  call: async ({ db, config }): Promise<number> => {
    const { retentionDays } = config;
    return retentionDays ? eraseContentOlderThan(db, Number(retentionDays)) : 0;
  },
});
