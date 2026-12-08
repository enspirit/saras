// The Message-ID of the email an email answers (In-Reply-To) is kept, so that a reply without
// References joins the thread of the email it answers (decision 0041). Nothing is known of it for
// the emails kept before: their threads stay as they were, and are not joined again.
//
// Nothing is removed: the version before this one keeps working, its inserts leave the column empty.
import type { Migration } from '../migrations.ts';

const sql = `
ALTER TABLE emails ADD COLUMN in_reply_to TEXT NOT NULL DEFAULT '';
`;

export const theEmailAnsweredIsKept: Migration = { id: '0019-the-email-answered-is-kept', sql };
