// A sorting line on a conversation that starts may speak only of an email that carries a file, and may forward that email to an
// address (decision 0154). `files` is one more condition, false for every line kept, and part of what makes a line one; `forward_to`
// is what it does besides what it gives, and is not. A new email a line forwards says which email it forwards: its files are read
// from that email's mailbox as it is handed over. A server of the version before reads a line of files as one of any email, and
// hands such a new email over without its files: until the upgrade is over, a forward may leave without them.
import type { Migration } from '../migrations.ts';

const sql = `
ALTER TABLE sorting_lines ADD COLUMN files BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE sorting_lines ADD COLUMN forward_to TEXT;
ALTER TABLE sorting_lines ADD CONSTRAINT sorting_lines_forward_at_start CHECK ((NOT files AND forward_to IS NULL) OR on_event = 'start');
DROP INDEX sorting_lines_once;
CREATE UNIQUE INDEX sorting_lines_once ON sorting_lines (org_id, COALESCE(account_id, 0), COALESCE(pattern, ''), COALESCE(subject, ''), newsletter, machine, person, files, on_event, COALESCE(standing_in, '{}'), COALESCE(having_json, ''), COALESCE(after_days, 0), COALESCE(after_hours, 0), COALESCE(effect, ''));
ALTER TABLE replies ADD COLUMN forwards_email_id INTEGER REFERENCES emails(id) ON DELETE SET NULL;
CREATE OR REPLACE VIEW new_emails AS
  SELECT id, org_id, user_id, account_id, subject, final_html AS html, to_json, cc_json, bcc_json, begins_in AS status, mode,
         sent_at AS saved_at, leaves_at, message_id, handed_at, not_sent, attributes_json, forwards_email_id
  FROM replies WHERE email_id IS NULL AND mode <> 'sent';
`;

export const aSortingLineMayForward: Migration = { id: '0056-a-sorting-line-may-forward', sql };
