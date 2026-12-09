// A reply that is sent is an email of its thread (decision 0042): the reply keeps the email kept for it.
// The replies kept before have none, and read as they did.
import type { Migration } from '../migrations.ts';

const sql = `
ALTER TABLE replies ADD COLUMN IF NOT EXISTS message_email_id INTEGER REFERENCES emails(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS replies_message_email ON replies (message_email_id);
`;

export const aSentReplyIsAnEmail: Migration = { id: '0022-a-sent-reply-is-an-email', sql };
