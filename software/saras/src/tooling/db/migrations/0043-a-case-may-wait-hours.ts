// A case of an effect in the mailbox may say for how many hours the thread stands where it names, instead of days (decision 0104):
// one at least, a week at most; a line says one or the other, and only a case says hours. Two cases that differ by their hours are
// two lines. A server of the previous version reads a case of hours as one of no delay, and writes no line until the upgrade is
// over: the key of a line changes under it.
import type { Migration } from '../migrations.ts';

const sql = `
ALTER TABLE sorting_lines ADD COLUMN after_hours INT CHECK (after_hours BETWEEN 1 AND 168);
ALTER TABLE sorting_lines ADD CONSTRAINT sorting_lines_hours_of_a_case CHECK (after_hours IS NULL OR (on_event = 'in' AND after_days IS NULL));
DROP INDEX sorting_lines_once;
CREATE UNIQUE INDEX sorting_lines_once ON sorting_lines (org_id, COALESCE(account_id, 0), COALESCE(pattern, ''), COALESCE(subject, ''), newsletter, on_event, COALESCE(standing_in, '{}'), COALESCE(having_json, ''), COALESCE(after_days, 0), COALESCE(after_hours, 0), COALESCE(effect, ''));
`;

export const aCaseMayWaitHours: Migration = { id: '0043-a-case-may-wait-hours', sql };
