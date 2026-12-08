// Where a thread stands is kept on the thread, not on each of its emails (decision 0041): a
// reply, a correction or a rule now says where the conversation stands, and every email of it
// stands there with it. A thread takes the state of its newest email, which is where it stood
// for the member reading it last.
//
// The state moves from `emails` to `threads`, and leaves `emails`: no server of the version
// before this one is kept running on the result. Nothing of an email is lost.
import type { Migration } from '../migrations.ts';

const sql = `
ALTER TABLE threads
  ADD COLUMN status TEXT NOT NULL DEFAULT 'needs_reply' CHECK (status IN ('needs_reply','no_reply','ignored','sent')),
  ADD COLUMN triage_source TEXT,
  ADD COLUMN triage_reason TEXT NOT NULL DEFAULT '';
UPDATE threads t SET status = n.status, triage_source = n.triage_source, triage_reason = n.triage_reason
  FROM (SELECT DISTINCT ON (thread_ref) thread_ref, status, triage_source, triage_reason FROM emails ORDER BY thread_ref, date DESC, id DESC) n
  WHERE n.thread_ref = t.id;
ALTER TABLE emails ALTER COLUMN thread_ref SET NOT NULL;
ALTER TABLE emails DROP COLUMN status, DROP COLUMN triage_source, DROP COLUMN triage_reason;
CREATE INDEX threads_status ON threads (account_id, status);
-- What the operations specify as an email: each keeps where its thread stands. Read only.
CREATE VIEW emails_standing AS SELECT e.*, t.status, t.triage_source, t.triage_reason FROM emails e JOIN threads t ON t.id = e.thread_ref;
`;

export const theThreadHoldsWhereItStands: Migration = { id: '0018-the-thread-holds-where-it-stands', sql };
