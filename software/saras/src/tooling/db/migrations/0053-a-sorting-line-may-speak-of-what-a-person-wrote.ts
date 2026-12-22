// A sorting line may speak only of what a person wrote (decision 0136): of the emails that are no newsletter and that no machine
// sent. It is one more condition, false for every line kept, that a line on a conversation that starts may name alone, and part
// of what makes a line one. As for 0052, a server of the version before writes its lines without it once the upgrade is over,
// not while the key of a line changes under it; it reads a line of persons as one of any email until it is upgraded.
import type { Migration } from '../migrations.ts';

const sql = `
ALTER TABLE sorting_lines ADD COLUMN person BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE sorting_lines DROP CONSTRAINT sorting_lines_speak_of_something;
ALTER TABLE sorting_lines ADD CONSTRAINT sorting_lines_speak_of_something CHECK (pattern IS NOT NULL OR subject IS NOT NULL OR newsletter OR machine OR person OR on_event NOT IN ('start', 'email'));
DROP INDEX sorting_lines_once;
CREATE UNIQUE INDEX sorting_lines_once ON sorting_lines (org_id, COALESCE(account_id, 0), COALESCE(pattern, ''), COALESCE(subject, ''), newsletter, machine, person, on_event, COALESCE(standing_in, '{}'), COALESCE(having_json, ''), COALESCE(after_days, 0), COALESCE(after_hours, 0), COALESCE(effect, ''));
`;

export const aSortingLineMaySpeakOfWhatAPersonWrote: Migration = { id: '0053-a-sorting-line-may-speak-of-what-a-person-wrote', sql };
