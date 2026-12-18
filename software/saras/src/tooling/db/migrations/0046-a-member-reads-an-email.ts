// An email is read or unread, as its mailbox flags it, and a member reading it marks it read there too (decision 0112): no case of
// what becomes of the emails in their mailbox marks them read any more. Those written are forgotten. What was kept before the
// upgrade is read, so that nothing that was there looks new; and so is what a server of the version before keeps, which says
// nothing of it. The constraint on `effect` stays as it was, and so does `threads.told_read`, which that server still writes: this
// one writes no case that marks read, and reads none.
import type { Migration } from '../migrations.ts';

const sql = `
ALTER TABLE emails ADD COLUMN read BOOLEAN NOT NULL DEFAULT true;
DELETE FROM sorting_lines WHERE on_event = 'in' AND effect = 'read';
-- What the operations specify as an email: whether it is read, with the rest.
DROP VIEW emails_standing;
CREATE VIEW emails_standing AS SELECT e.*, t.status, t.attributes_json, t.status_rule FROM emails e JOIN threads t ON t.id = e.thread_ref;
`;

export const aMemberReadsAnEmail: Migration = { id: '0046-a-member-reads-an-email', sql };
