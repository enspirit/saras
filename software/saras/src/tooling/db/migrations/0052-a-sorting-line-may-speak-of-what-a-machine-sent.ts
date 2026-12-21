// A sorting line may speak only of what a machine sent (decision 0134): of the emails whose headers say they were generated or
// sent in bulk, or that come from an address nobody reads, which a fetch keeps with every email. It is one more condition, false
// for every line kept, that a line on a conversation that starts may name alone, and part of what makes a line one. A server of
// the version before writes its lines without it once the upgrade is over, not while the key of a line changes under it, as for
// each condition before this one (0038).
import type { Migration } from '../migrations.ts';

const sql = `
ALTER TABLE sorting_lines ADD COLUMN machine BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE sorting_lines DROP CONSTRAINT sorting_lines_speak_of_something;
ALTER TABLE sorting_lines ADD CONSTRAINT sorting_lines_speak_of_something CHECK (pattern IS NOT NULL OR subject IS NOT NULL OR newsletter OR machine OR on_event NOT IN ('start', 'email'));
DROP INDEX sorting_lines_once;
CREATE UNIQUE INDEX sorting_lines_once ON sorting_lines (org_id, COALESCE(account_id, 0), COALESCE(pattern, ''), COALESCE(subject, ''), newsletter, machine, on_event, COALESCE(standing_in, '{}'), COALESCE(having_json, ''), COALESCE(after_days, 0), COALESCE(after_hours, 0), COALESCE(effect, ''));
`;

export const aSortingLineMaySpeakOfWhatAMachineSent: Migration = { id: '0052-a-sorting-line-may-speak-of-what-a-machine-sent', sql };
