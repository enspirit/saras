// An email is found by its Message-ID, which is how a batch of emails finds the threads it joins,
// and what a reply was sent for, in one statement (decision 0061). The index is built without
// locking the emails, which a fetch writes all the time: CREATE INDEX CONCURRENTLY cannot run in a
// transaction, so this migration runs outside one (see outsideTransaction in migrations.ts). A
// failed build leaves an invalid index behind, which the next attempt drops before building.
import type { Migration } from '../migrations.ts';

const sql = `
DROP INDEX CONCURRENTLY IF EXISTS emails_message;
CREATE INDEX CONCURRENTLY emails_message ON emails (account_id, message_id);
`;

export const anEmailIsFoundByItsMessageId: Migration = { id: '0027-an-email-is-found-by-its-message-id', sql, outsideTransaction: true };
