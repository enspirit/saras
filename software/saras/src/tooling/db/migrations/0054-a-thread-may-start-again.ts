// A thread may start again (decision 0141): when its organisation is reset, it is to sort as when it was fetched, and what was
// written in it before is no longer a member's word that a rule leaves alone. The moment is kept on the thread: none, for every
// thread there is, which is what a server of the version before reads and writes.
import type { Migration } from '../migrations.ts';

const sql = `
ALTER TABLE threads ADD COLUMN started_again TIMESTAMPTZ;
`;

export const aThreadMayStartAgain: Migration = { id: '0054-a-thread-may-start-again', sql };
