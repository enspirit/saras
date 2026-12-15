// A sorting line may speak of newsletters (decision 0090): of the emails whose headers say how to
// unsubscribe or name their list, which a fetch keeps with every email. A line names who,
// words of the subject or newsletters, one at least, and is one per conditions and mailbox. The
// server of 0037 writes no line while an upgrade lasts (its key is not the index any more), and
// would read a line of newsletters alone as a line of anyone: decision 0090 says why it is let be.
import type { Migration } from '../migrations.ts';

const sql = `
ALTER TABLE sorting_lines ADD COLUMN newsletter BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE sorting_lines DROP CONSTRAINT sorting_lines_speak_of_something;
ALTER TABLE sorting_lines ADD CONSTRAINT sorting_lines_speak_of_something CHECK (pattern IS NOT NULL OR subject IS NOT NULL OR newsletter);
DROP INDEX sorting_lines_once;
CREATE UNIQUE INDEX sorting_lines_once ON sorting_lines (org_id, COALESCE(account_id, 0), COALESCE(pattern, ''), COALESCE(subject, ''), newsletter);
`;

export const aSortingLineMaySpeakOfNewsletters: Migration = { id: '0038-a-sorting-line-may-speak-of-newsletters', sql };
