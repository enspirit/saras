// A reply has blind copies (decision 0056): who receives it without the others knowing. They are
// kept with the reply, draft or sent, and with the email a sent reply becomes, which is where the
// thread shows them to the members of the mailbox. An email fetched from what the mailbox sent
// keeps those its own copy names. A server of the version before writes neither column: both
// start empty.
import type { Migration } from '../migrations.ts';

const sql = `
ALTER TABLE replies ADD COLUMN bcc_json TEXT NOT NULL DEFAULT '[]';
ALTER TABLE emails ADD COLUMN bcc_json TEXT NOT NULL DEFAULT '[]';
`;

export const aReplyHasBlindCopies: Migration = { id: '0024-a-reply-has-blind-copies', sql };
