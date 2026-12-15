// A sorting line may speak of the subject of a thread (decision 0089): who began it becomes
// optional, words of its subject are another condition, and a line names one at least. A line is
// one per conditions and mailbox. A server of the version before writes no line while the
// upgrade lasts, its statement naming the key of a line as it was; it reads the lines through
// `sender_lines`, which shows it only the lines of a sender alone, so that it never reads a line
// of a sender and words as a line of the sender.
import type { Migration } from '../migrations.ts';

const sql = `
ALTER TABLE sorting_lines ALTER COLUMN pattern DROP NOT NULL;
ALTER TABLE sorting_lines ADD COLUMN subject TEXT;
CREATE OR REPLACE VIEW sender_lines AS SELECT id, org_id, account_id, user_id, pattern, gives_json, created_at FROM sorting_lines WHERE subject IS NULL;
ALTER TABLE sorting_lines ADD CONSTRAINT sorting_lines_speak_of_something CHECK (pattern IS NOT NULL OR subject IS NOT NULL);
DROP INDEX sorting_lines_once;
CREATE UNIQUE INDEX sorting_lines_once ON sorting_lines (org_id, COALESCE(account_id, 0), COALESCE(pattern, ''), COALESCE(subject, ''));
`;

export const aSortingLineMaySpeakOfTheSubject: Migration = { id: '0037-a-sorting-line-may-speak-of-the-subject', sql };
