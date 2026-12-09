// The attributes of an organisation say something of a conversation, not of one of its emails:
// what it is about, who takes it, how urgent it is. Their values are kept on the thread, beside
// the step it stands in, and an email tells those of its thread (decision 0044).
//
// A thread takes the values its emails had: where two emails of a thread had a value for the same
// attribute, the newer email's is kept, which is the one the thread showed.
//
// No server of the version before this one runs on the result: the values leave `emails`.
import type { Migration } from '../migrations.ts';

const sql = `
ALTER TABLE threads ADD COLUMN attributes_json TEXT NOT NULL DEFAULT '{}';
UPDATE threads t SET attributes_json = v.merged
  FROM (SELECT e.thread_ref, jsonb_object_agg(kv.key, kv.value ORDER BY e.date, e.id)::text AS merged
          FROM emails e CROSS JOIN LATERAL jsonb_each(e.attributes_json::jsonb) kv GROUP BY e.thread_ref) v
  WHERE v.thread_ref = t.id;
DROP VIEW emails_standing;
ALTER TABLE emails DROP COLUMN attributes_json;
-- What the operations specify as an email: each keeps where its thread stands, and the values it has. Read only.
CREATE VIEW emails_standing AS SELECT e.*, t.status, t.attributes_json FROM emails e JOIN threads t ON t.id = e.thread_ref;
`;

export const aThreadHoldsTheValuesOfItsAttributes: Migration = { id: '0018-a-thread-holds-the-values-of-its-attributes', sql };
