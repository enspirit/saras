// A sorting line may answer a reply (decision 0092): an email of theirs that joins a thread standing
// in a step the line names, by key or by kind. A line answers a thread that starts, as every line
// kept does, or a reply; only a line on a reply names steps, and it needs no other condition.
import type { Migration } from '../migrations.ts';

const sql = `
ALTER TABLE sorting_lines ADD COLUMN on_event TEXT NOT NULL DEFAULT 'start' CHECK (on_event IN ('start', 'reply'));
ALTER TABLE sorting_lines ADD COLUMN standing_in TEXT[];
ALTER TABLE sorting_lines ADD CONSTRAINT sorting_lines_reply_stands_somewhere CHECK (CASE WHEN on_event = 'reply' THEN COALESCE(cardinality(standing_in), 0) > 0 ELSE standing_in IS NULL END);
ALTER TABLE sorting_lines DROP CONSTRAINT sorting_lines_speak_of_something;
ALTER TABLE sorting_lines ADD CONSTRAINT sorting_lines_speak_of_something CHECK (pattern IS NOT NULL OR subject IS NOT NULL OR newsletter OR on_event = 'reply');
DROP INDEX sorting_lines_once;
CREATE UNIQUE INDEX sorting_lines_once ON sorting_lines (org_id, COALESCE(account_id, 0), COALESCE(pattern, ''), COALESCE(subject, ''), newsletter, on_event, COALESCE(standing_in, '{}'));
`;

export const aSortingLineMayAnswerAReply: Migration = { id: '0039-a-sorting-line-may-answer-a-reply', sql };
