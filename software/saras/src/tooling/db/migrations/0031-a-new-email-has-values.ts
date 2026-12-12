// A new email is written where its writer is: from a board, whose conditions say what a thread must
// be to show there (decision 0075). It keeps the values its thread will begin with, for the attributes
// of the organisation, as a thread keeps its own: `{ key: { value } }`. A server of the version before
// does not read the column, and the threads it begins have no value, as before.
import type { Migration } from '../migrations.ts';

const sql = `ALTER TABLE new_emails ADD COLUMN attributes_json TEXT NOT NULL DEFAULT '{}';`;

export const aNewEmailHasValues: Migration = { id: '0031-a-new-email-has-values', sql };
