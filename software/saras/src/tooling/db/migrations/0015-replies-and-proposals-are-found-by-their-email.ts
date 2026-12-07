// The replies and the proposals of an email are found by it, and the replies written with a
// prompt by it: the list of emails reads the last reply of each, an email is opened on its last
// proposal, the prompts are listed with how often each was used, and an email erased takes its
// replies and proposals with it. Each of these read the whole table. An index changes nothing of
// what is read or written: the version before this one works on it as it did.
import type { Migration } from '../migrations.ts';

const sql = `
CREATE INDEX IF NOT EXISTS replies_of_email ON replies (email_id, id);
CREATE INDEX IF NOT EXISTS replies_of_prompt ON replies (prompt_id);
CREATE INDEX IF NOT EXISTS drafts_of_email ON drafts (email_id, id);
`;

export const repliesAndProposalsAreFoundByTheirEmail: Migration = { id: '0015-replies-and-proposals-are-found-by-their-email', sql };
