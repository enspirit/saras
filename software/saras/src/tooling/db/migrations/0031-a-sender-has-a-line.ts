// The senders are a rule of the organisation, a table of lines (decision 0071): a pattern of an
// address, what a thread it starts is given, and the mailbox the line holds for, every mailbox of
// the organisation when it names none; one line per pattern and mailbox. A pattern names one domain,
// after its `@`, and the lines are found by it. A thread says which rule
// put it where it stands, and nothing once a member moved it. A server of the version before reads
// none of this and writes none: the threads it starts are to sort, and it leaves what a rule said
// of a thread it moves, which is then told a moment longer as a rule's.
import type { Migration } from '../migrations.ts';

const sql = `
CREATE TABLE sender_lines (
  id SERIAL PRIMARY KEY,
  org_id INTEGER NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  account_id INTEGER REFERENCES accounts(id) ON DELETE CASCADE,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  pattern TEXT NOT NULL,
  gives_json TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX sender_lines_once ON sender_lines (org_id, COALESCE(account_id, 0), pattern);
CREATE INDEX sender_lines_by_domain ON sender_lines (org_id, split_part(pattern, '@', 2));
ALTER TABLE threads ADD COLUMN status_rule TEXT;
-- What the operations specify as an email: each keeps where its thread stands, which rule put it there, and the values it has. Read only.
DROP VIEW emails_standing;
CREATE VIEW emails_standing AS SELECT e.*, t.status, t.attributes_json, t.status_rule FROM emails e JOIN threads t ON t.id = e.thread_ref;
`;

export const aSenderHasALine: Migration = { id: '0031-a-sender-has-a-line', sql };
