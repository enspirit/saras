// Emails belong to a thread, and the thread is what a state will be kept on
// (decision 0041). Each email gets the thread of its conversation, as threadKeyOf computes it
// for a fetched one: the provider's thread, else the root of its References, else its own
// Message-ID, else itself. The emails kept before this one are given their threads here.
//
// The version before this one does not know the column: its inserts leave it empty, and it works
// as it did. Nothing it keeps is refused.
import type { Migration } from '../migrations.ts';

/** The thread key of an email, as SQL computes it: the same rule as `threadKeyOf`, for the row `alias` names. */
const keyOf = (alias: string): string => `CASE
  WHEN COALESCE(${alias}.thread_id, '') <> '' THEN 'p:' || ${alias}.thread_id
  WHEN COALESCE((regexp_split_to_array(btrim(${alias}.refs), '\\s+'))[1], '') <> '' THEN 'm:' || (regexp_split_to_array(btrim(${alias}.refs), '\\s+'))[1]
  WHEN COALESCE(${alias}.message_id, '') <> '' THEN 'm:' || ${alias}.message_id
  ELSE 'e:' || ${alias}.provider_id
END`;

const sql = `
CREATE TABLE threads (
  id SERIAL PRIMARY KEY,
  account_id INTEGER NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  key TEXT NOT NULL,
  UNIQUE (account_id, key)
);
INSERT INTO threads (account_id, key) SELECT DISTINCT p.account_id, ${keyOf('p')} FROM emails p;
ALTER TABLE emails ADD COLUMN thread_ref INTEGER REFERENCES threads(id) ON DELETE SET NULL;
UPDATE emails e SET thread_ref = t.id FROM threads t WHERE t.account_id = e.account_id AND t.key = ${keyOf('e')};
CREATE INDEX emails_thread ON emails (thread_ref);
`;

export const emailsBelongToAThread: Migration = { id: '0017-emails-belong-to-a-thread', sql };
