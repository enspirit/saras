// An address is connected once on the installation, whatever its kind and in whatever
// organisation: it was once per organisation and kind. On a database that holds an address
// twice the index cannot be made, the migration is taken back whole and the server does not
// start: the duplicate is for the operator to settle, and none is known.
//
// The version before this one still looks for an address in its own organisation and of one
// kind only: where it finds none and another has it, it meets the index, and answers 500 where
// this version answers 409, for as long as both run.
import type { Migration } from '../migrations.ts';

const sql = `
CREATE UNIQUE INDEX accounts_address ON accounts (email);
DROP INDEX accounts_identity;
`;

export const aMailboxIsConnectedOnce: Migration = { id: '0008-a-mailbox-is-connected-once', sql };
