// A reply sent waits a moment before it leaves, and can be taken back meanwhile (decision 0060):
// between a draft and a reply sent, it is leaving. It keeps when it leaves, the Message-ID it will
// carry, made once, when it was handed to the mailbox, so that it is never handed twice, and, back
// to a draft, why it did not leave. One reply at most is leaving for an email. A server of the
// version before writes none of this: it goes on with drafts and replies sent, and makes none leave.
import type { Migration } from '../migrations.ts';

const sql = `
ALTER TABLE replies DROP CONSTRAINT IF EXISTS replies_mode_check;
ALTER TABLE replies ADD CONSTRAINT replies_mode_check CHECK (mode IN ('sent','draft','leaving'));
ALTER TABLE replies ADD COLUMN leaves_at TIMESTAMPTZ;
ALTER TABLE replies ADD COLUMN message_id TEXT;
ALTER TABLE replies ADD COLUMN handed_at TIMESTAMPTZ;
ALTER TABLE replies ADD COLUMN not_sent TEXT;
CREATE UNIQUE INDEX replies_one_leaving_per_email ON replies (email_id) WHERE mode = 'leaving';
CREATE INDEX replies_leaving ON replies (leaves_at) WHERE mode = 'leaving';
`;

export const aReplyLeavesAfterAMoment: Migration = { id: '0025-a-reply-leaves-after-a-moment', sql };
