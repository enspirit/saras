// Emails belong to a thread, and the thread holds where the conversation stands (decision 0041):
// one of the five steps, which only a member changes. Each email gets the thread of its
// conversation, as threadKeyOf computes it for a fetched one: the provider's thread, else the root
// of its References, else its own Message-ID, else itself. A thread takes the place of its newest
// email, which is where it stood for the member reading it last: needs_reply is To reply (todo),
// no_reply is Solved (none). A thread that starts stands in To sort.
//
// An email keeps the Message-ID it answers (In-Reply-To), and whether the mailbox sent it rather
// than received it (decision 0042). Nothing sorts on its own any more (decision 0043): the rule of
// an attribute, who decides it, the setting that put automated mail aside, and who or what sorted
// an email and why are no longer kept.
//
// No server of the version before this one runs on the result: where an email stands leaves
// `emails`. Nothing of an email is lost; the rules that were written are.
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
  status TEXT NOT NULL DEFAULT 'sort' CHECK (status IN ('sort', 'todo', 'sent', 'none', 'ignored')),
  UNIQUE (account_id, key)
);
INSERT INTO threads (account_id, key, status)
  SELECT DISTINCT ON (k.account_id, k.key) k.account_id, k.key,
         CASE k.status WHEN 'needs_reply' THEN 'todo' WHEN 'no_reply' THEN 'none' ELSE k.status END
  FROM (SELECT p.account_id, p.status, p.date, p.id, ${keyOf('p')} AS key FROM emails p) k
  ORDER BY k.account_id, k.key, k.date DESC, k.id DESC;
ALTER TABLE emails
  ADD COLUMN thread_ref INTEGER REFERENCES threads(id) ON DELETE CASCADE,
  ADD COLUMN in_reply_to TEXT NOT NULL DEFAULT '',
  ADD COLUMN sent BOOLEAN NOT NULL DEFAULT false;
UPDATE emails e SET thread_ref = t.id FROM threads t WHERE t.account_id = e.account_id AND t.key = ${keyOf('e')};
ALTER TABLE emails ALTER COLUMN thread_ref SET NOT NULL;
ALTER TABLE emails DROP COLUMN status, DROP COLUMN triage_source, DROP COLUMN triage_reason;
CREATE INDEX emails_thread ON emails (thread_ref);
CREATE INDEX threads_status ON threads (account_id, status);
ALTER TABLE attributes DROP COLUMN decided_by, DROP COLUMN elo;
ALTER TABLE organizations DROP COLUMN skip_automated;
-- What the operations specify as an email: each keeps where its thread stands. Read only.
CREATE VIEW emails_standing AS SELECT e.*, t.status FROM emails e JOIN threads t ON t.id = e.thread_ref;
`;

export const emailsBelongToAThread: Migration = { id: '0017-emails-belong-to-a-thread', sql };
