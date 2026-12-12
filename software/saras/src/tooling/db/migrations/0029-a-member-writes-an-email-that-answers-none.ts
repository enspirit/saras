// A member writes an email that answers none (decision 0072), and it is kept where what a member writes is kept: in `replies`
// (decision 0078). A reply answered an email and was found by it; a row may now answer none, and then says what the email would
// have said for it: the organisation and the mailbox it is written in, its subject, the step its thread begins in and the values
// it begins with (decision 0075). A member writes as many as they want, each a draft or leaving; one that left is the email that
// began its thread, which the row then names (`begun_email_id`) and keeps nothing else of but who wrote it, as the row of a reply
// sent does. `new_emails` is the view of those being written, for what reads them. A server of the
// version before reads `replies` by the email answered, and finds none of these: its clock passes over one that is due, which
// waits for a server of this version. The steps a thread may begin in are the server's to say, as it gives them: they are listed by no
// constraint here, `threads.status` holding the one list.
import type { Migration } from '../migrations.ts';

const sql = `
ALTER TABLE replies ALTER COLUMN email_id DROP NOT NULL;
ALTER TABLE replies ADD COLUMN org_id INTEGER REFERENCES organizations(id) ON DELETE CASCADE;
ALTER TABLE replies ADD COLUMN account_id INTEGER REFERENCES accounts(id) ON DELETE CASCADE;
ALTER TABLE replies ADD COLUMN subject TEXT NOT NULL DEFAULT '';
ALTER TABLE replies ADD COLUMN begins_in TEXT;
ALTER TABLE replies ADD COLUMN attributes_json TEXT NOT NULL DEFAULT '{}';
ALTER TABLE replies ADD COLUMN begun_email_id INTEGER REFERENCES emails(id) ON DELETE CASCADE;
ALTER TABLE replies ADD CONSTRAINT replies_answer_or_begin
  CHECK (email_id IS NOT NULL OR (org_id IS NOT NULL AND account_id IS NOT NULL AND begins_in IS NOT NULL AND (mode <> 'sent' OR begun_email_id IS NOT NULL)));
CREATE INDEX replies_new_emails_of_member ON replies (org_id, user_id) WHERE email_id IS NULL;

CREATE VIEW new_emails AS
  SELECT id, org_id, user_id, account_id, subject, final_html AS html, to_json, cc_json, bcc_json, begins_in AS status, mode,
         sent_at AS saved_at, leaves_at, message_id, handed_at, not_sent, attributes_json
  FROM replies WHERE email_id IS NULL AND mode <> 'sent';
`;

export const aMemberWritesAnEmailThatAnswersNone: Migration = { id: '0029-a-member-writes-an-email-that-answers-none', sql };
