// A member attaches files to what they write (decision 0073): to the reply to an email, or to the
// new email they write. A file waits here, whole, until what it goes with left or was discarded,
// and nothing is kept of its content after that: the email kept for what left says its name, its
// type and its size, as it does of a file received. It is held by the email it is a reply to, or
// by the member who writes a new email, in the organisation they write it in: by one, never both.
// The content is kept as base64 text, which is what the member's browser gave and what a mail
// carries. A server of the version before knows nothing of this table, and goes on as it did:
// what it sends carries no file.
import type { Migration } from '../migrations.ts';

const sql = `
CREATE TABLE files_to_send (
  id SERIAL PRIMARY KEY,
  email_id INTEGER REFERENCES emails(id) ON DELETE CASCADE,
  org_id INTEGER REFERENCES organizations(id) ON DELETE CASCADE,
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  type TEXT NOT NULL DEFAULT 'application/octet-stream',
  size INTEGER NOT NULL,
  content TEXT NOT NULL,
  added_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK ((email_id IS NOT NULL AND org_id IS NULL AND user_id IS NULL) OR (email_id IS NULL AND org_id IS NOT NULL AND user_id IS NOT NULL))
);
CREATE INDEX files_to_send_of_email ON files_to_send (email_id) WHERE email_id IS NOT NULL;
CREATE INDEX files_to_send_of_member ON files_to_send (org_id, user_id) WHERE email_id IS NULL;
`;

export const aFileWaitsToBeSent: Migration = { id: '0031-a-file-waits-to-be-sent', sql };
