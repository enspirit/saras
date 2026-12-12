// A file a member attaches to what they write waits in saras until that left or was discarded (decision 0073). It is held by
// what it waits for, the row of `replies` that is the draft of a reply or of a new email, and goes with it: discarded, past
// retention, or with the email, the mailbox, the membership or the organisation the row goes with. Its content is kept whole,
// in base64, for that long and no longer: when the row left, its files are dropped, and the email kept says their names and sizes.
// A server of the version before does not read the table.
import type { Migration } from '../migrations.ts';

const sql = `
CREATE TABLE files_to_send (
  id SERIAL PRIMARY KEY,
  reply_id INTEGER NOT NULL REFERENCES replies(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  type TEXT NOT NULL DEFAULT 'application/octet-stream',
  size INTEGER NOT NULL,
  content TEXT NOT NULL,
  added_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX files_to_send_of_reply ON files_to_send (reply_id, id);
`;

export const aFileWaitsToBeSent: Migration = { id: '0030-a-file-waits-to-be-sent', sql };
