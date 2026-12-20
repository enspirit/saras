// A rule answers three moments of a conversation (decision 0126): it starts, someone writes in it again, it rests. The lines on a
// reply become lines on someone writing again, which say the same of any email that joins, saras's own aside; those on any email
// become lines on a conversation that starts, where such a line does not say the same already, which then gives way to the newer.
// The constraint still admits both, so that a server of the version before writes what it writes until the upgrade is over: the
// lines it writes on a reply or on any email are asked on no event.
import type { Migration } from '../migrations.ts';

const SAME = `s.org_id = e.org_id AND COALESCE(s.account_id, 0) = COALESCE(e.account_id, 0) AND COALESCE(s.pattern, '') = COALESCE(e.pattern, '')
  AND COALESCE(s.subject, '') = COALESCE(e.subject, '') AND s.newsletter = e.newsletter`;

const sql = `
ALTER TABLE sorting_lines DROP CONSTRAINT sorting_lines_on_event_check;
ALTER TABLE sorting_lines ADD CONSTRAINT sorting_lines_on_event_check CHECK (on_event IN ('start', 'write', 'reply', 'stay', 'in', 'email'));
DELETE FROM sorting_lines s WHERE s.on_event = 'start' AND EXISTS (SELECT 1 FROM sorting_lines e WHERE e.on_event = 'email' AND ${SAME});
UPDATE sorting_lines SET on_event = 'start' WHERE on_event = 'email';
UPDATE sorting_lines SET on_event = 'write' WHERE on_event = 'reply';
`;

export const aRuleAnswersThreeMomentsOfAConversation: Migration = { id: '0050-a-rule-answers-three-moments-of-a-conversation', sql };
