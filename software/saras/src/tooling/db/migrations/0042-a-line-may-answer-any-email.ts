// A sorting line may answer any email of theirs (decision 0103): a thread it starts, or one it joins, wherever the thread stands.
// Such a line, as a line on a thread that starts, names no step and speaks of something. A server of the previous version reads
// it and asks it on no event: it moves nothing there, until the upgrade is over.
import type { Migration } from '../migrations.ts';

const sql = `
ALTER TABLE sorting_lines DROP CONSTRAINT sorting_lines_on_event_check;
ALTER TABLE sorting_lines ADD CONSTRAINT sorting_lines_on_event_check CHECK (on_event IN ('start', 'reply', 'stay', 'in', 'email'));
ALTER TABLE sorting_lines DROP CONSTRAINT sorting_lines_reply_stands_somewhere;
ALTER TABLE sorting_lines ADD CONSTRAINT sorting_lines_reply_stands_somewhere CHECK ((on_event IN ('start', 'email')) = (standing_in IS NULL) AND (standing_in IS NULL OR cardinality(standing_in) > 0));
ALTER TABLE sorting_lines DROP CONSTRAINT sorting_lines_speak_of_something;
ALTER TABLE sorting_lines ADD CONSTRAINT sorting_lines_speak_of_something CHECK (pattern IS NOT NULL OR subject IS NOT NULL OR newsletter OR on_event NOT IN ('start', 'email'));
`;

export const aLineMayAnswerAnyEmail: Migration = { id: '0042-a-line-may-answer-any-email', sql };
