// A sorting line may speak of newsletters (decision 0090): of the emails whose headers say how to
// unsubscribe or name their list, which a fetch keeps with every email. A line names who,
// words of the subject or newsletters, one at least, and is one per conditions and mailbox. A
// server of the version before writes no line while an upgrade lasts (its key is not the index
// any more), and `sender_lines` hides from it the lines of newsletters, which it would read as
// lines of a sender alone.
import type { Migration } from '../migrations.ts';

const sql = `
ALTER TABLE sorting_lines ADD COLUMN newsletter BOOLEAN NOT NULL DEFAULT false;
CREATE OR REPLACE VIEW sender_lines AS SELECT id, org_id, account_id, user_id, pattern, gives_json, created_at FROM sorting_lines WHERE subject IS NULL AND NOT newsletter;
ALTER TABLE sorting_lines DROP CONSTRAINT sorting_lines_speak_of_something;
ALTER TABLE sorting_lines ADD CONSTRAINT sorting_lines_speak_of_something CHECK (pattern IS NOT NULL OR subject IS NOT NULL OR newsletter);
DROP INDEX sorting_lines_once;
CREATE UNIQUE INDEX sorting_lines_once ON sorting_lines (org_id, COALESCE(account_id, 0), COALESCE(pattern, ''), COALESCE(subject, ''), newsletter);
`;

export const aSortingLineMaySpeakOfNewsletters: Migration = { id: '0038-a-sorting-line-may-speak-of-newsletters', sql };
