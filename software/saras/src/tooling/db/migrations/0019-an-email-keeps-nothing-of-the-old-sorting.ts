// Two columns of `emails` were left for a version of the server that is gone: the priority an
// email had before the priority was an attribute (decision 0014, migration 0006), and the prompt
// the AI suggested for it when it sorted (decision 0009). Nothing has read or written either
// since, and no server old enough to do so runs on a database with threads (migration 0017).
//
// The few headers that tell automated mail (`headers_json`) stay, and are still kept at fetch:
// nothing reads them now, and the rules that will come back need them of the mail already
// fetched (decision 0043).
import type { Migration } from '../migrations.ts';

const sql = `
DROP VIEW emails_standing;
ALTER TABLE emails DROP COLUMN priority, DROP COLUMN suggested_prompt_id;
-- What the operations specify as an email: each keeps where its thread stands, and the values it has. Read only.
CREATE VIEW emails_standing AS SELECT e.*, t.status, t.attributes_json FROM emails e JOIN threads t ON t.id = e.thread_ref;
`;

export const anEmailKeepsNothingOfTheOldSorting: Migration = { id: '0019-an-email-keeps-nothing-of-the-old-sorting', sql };
