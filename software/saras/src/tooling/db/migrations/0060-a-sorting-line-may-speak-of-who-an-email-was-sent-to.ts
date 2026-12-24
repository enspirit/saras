// A sorting line may speak of who an email was sent to, in To or Cc, as a pattern says it (decision 0159). `sent_to` is one more
// condition, none for every line kept, one a line may name alone, and part of what makes a line one. A server of the version before
// reads a line of who an email was sent to as one that does not say it, and writes no line while the key of a line changes under it.
// An email with a file is said here too to be something a line may name alone, which 0056 left out.
import type { Migration } from '../migrations.ts';

const sql = `
ALTER TABLE sorting_lines ADD COLUMN sent_to TEXT;
ALTER TABLE sorting_lines DROP CONSTRAINT sorting_lines_speak_of_something;
ALTER TABLE sorting_lines ADD CONSTRAINT sorting_lines_speak_of_something CHECK (pattern IS NOT NULL OR subject IS NOT NULL OR sent_to IS NOT NULL OR newsletter OR machine OR person OR files OR on_event NOT IN ('start', 'email'));
DROP INDEX sorting_lines_once;
CREATE UNIQUE INDEX sorting_lines_once ON sorting_lines (org_id, COALESCE(account_id, 0), COALESCE(pattern, ''), COALESCE(subject, ''), COALESCE(sent_to, ''), newsletter, machine, person, files, on_event, COALESCE(standing_in, '{}'), COALESCE(having_json, ''), COALESCE(after_days, 0), COALESCE(after_hours, 0), COALESCE(effect, ''));
`;

export const aSortingLineMaySpeakOfWhoAnEmailWasSentTo: Migration = { id: '0060-a-sorting-line-may-speak-of-who-an-email-was-sent-to', sql };
