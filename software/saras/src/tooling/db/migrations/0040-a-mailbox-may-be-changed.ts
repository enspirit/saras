// A mailbox may be changed by saras, or not (decision 0091): reached by its servers or through Microsoft, the access saras holds
// lets it mark read and move what the mailbox holds; through Google, only once the member let it (gmail.modify), which no Gmail
// mailbox connected before did. Its switches act on a mailbox that may be changed only.
import type { Migration } from '../migrations.ts';

const sql = `
ALTER TABLE accounts ADD COLUMN may_change BOOLEAN NOT NULL DEFAULT true;
UPDATE accounts SET may_change = false WHERE kind = 'google';
`;

export const aMailboxMayBeChanged: Migration = { id: '0040-a-mailbox-may-be-changed', sql };
