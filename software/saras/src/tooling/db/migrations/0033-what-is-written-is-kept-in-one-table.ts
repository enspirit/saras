// What a member writes is kept in one table, whether it answers an email or none (decision 0078). A new email had a table of
// its own, new_emails, with the columns of a reply over again: to whom, what it says, a draft or leaving, when it leaves, the
// Message-ID it will carry, when it was handed over, why it did not leave. It is now a row of `replies` that answers no email:
// it says the organisation and the mailbox it is written in, its subject, the step its thread begins in and the values it begins
// with. One at most per member of an organisation, as before; nothing is kept of one that left. `new_emails` stays as a view of
// those rows, for what reads them. A server of the version before reads `replies` by the email answered, and finds none of these:
// its clock passes over one that is due, which waits for a server of this version.
import type { Migration } from '../migrations.ts';

const sql = `
ALTER TABLE replies ALTER COLUMN email_id DROP NOT NULL;
ALTER TABLE replies ADD COLUMN org_id INTEGER REFERENCES organizations(id) ON DELETE CASCADE;
ALTER TABLE replies ADD COLUMN account_id INTEGER REFERENCES accounts(id) ON DELETE CASCADE;
ALTER TABLE replies ADD COLUMN subject TEXT NOT NULL DEFAULT '';
ALTER TABLE replies ADD COLUMN begins_in TEXT CHECK (begins_in IN ('sort', 'todo', 'sent', 'none', 'ignored'));
ALTER TABLE replies ADD COLUMN attributes_json TEXT NOT NULL DEFAULT '{}';
ALTER TABLE replies ADD CONSTRAINT replies_answer_or_begin
  CHECK (email_id IS NOT NULL OR (org_id IS NOT NULL AND account_id IS NOT NULL AND begins_in IS NOT NULL AND mode <> 'sent'));
CREATE UNIQUE INDEX replies_one_new_email_per_member ON replies (org_id, user_id) WHERE email_id IS NULL;

INSERT INTO replies (org_id, user_id, account_id, subject, final_text, final_html, to_json, cc_json, bcc_json, begins_in, attributes_json, mode, sent_at, leaves_at, message_id, handed_at, not_sent)
SELECT org_id, user_id, account_id, subject, '', html, to_json, cc_json, bcc_json, status, attributes_json, mode, saved_at, leaves_at, message_id, handed_at, not_sent FROM new_emails;
DROP TABLE new_emails;

CREATE VIEW new_emails AS
  SELECT id, org_id, user_id, account_id, subject, final_html AS html, to_json, cc_json, bcc_json, begins_in AS status, mode,
         sent_at AS saved_at, leaves_at, message_id, handed_at, not_sent, attributes_json
  FROM replies WHERE email_id IS NULL;
`;

export const whatIsWrittenIsKeptInOneTable: Migration = { id: '0033-what-is-written-is-kept-in-one-table', sql };
