// A member writes an email that answers none (decision 0072): it is kept here while it is written,
// a draft of theirs alone, then leaving for the moment it can be taken back, as a reply is
// (decision 0060). It keeps the step its thread will begin in: the first, unless its writer says
// another. One at most per member of an organisation. When it left it is an email of
// `emails`, in a thread it begins, and nothing of it stays here. A server of the version before
// knows nothing of this table, and goes on as it did.
import type { Migration } from '../migrations.ts';

const sql = `
CREATE TABLE new_emails (
  id SERIAL PRIMARY KEY,
  org_id INTEGER NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  account_id INTEGER NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  subject TEXT NOT NULL DEFAULT '',
  html TEXT NOT NULL DEFAULT '',
  to_json TEXT NOT NULL DEFAULT '[]',
  cc_json TEXT NOT NULL DEFAULT '[]',
  bcc_json TEXT NOT NULL DEFAULT '[]',
  status TEXT NOT NULL DEFAULT 'sort' CHECK (status IN ('sort', 'todo', 'sent', 'none', 'ignored')),
  mode TEXT NOT NULL DEFAULT 'draft' CHECK (mode IN ('draft','leaving')),
  saved_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  leaves_at TIMESTAMPTZ,
  message_id TEXT,
  handed_at TIMESTAMPTZ,
  not_sent TEXT,
  UNIQUE (org_id, user_id)
);
CREATE INDEX new_emails_leaving ON new_emails (leaves_at) WHERE mode = 'leaving';
`;

export const aMemberWritesANewEmail: Migration = { id: '0029-a-member-writes-a-new-email', sql };
