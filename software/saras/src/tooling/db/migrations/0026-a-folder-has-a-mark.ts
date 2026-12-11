// A folder is read two ways, forward from its mark and backward behind it (decision 0061). Of each
// folder saras reads of a mailbox, the one watched and the one the mailbox keeps what it sent in:
// its mark, up to which what entered it is known, by what its host counts by; what is left behind,
// still to bring of what it held before; and when the reading backward last started from its top.
// Of a mailbox, until when its host is not to be asked. The index that finds an email by its
// Message-ID is the next migration, which cannot run in a transaction.
// A folder with no row is one nothing is known of. A server of the version before writes none and
// reads none: it goes on fetching the whole window, and what it keeps the new one finds kept.
import type { Migration } from '../migrations.ts';

const sql = `
CREATE TABLE folder_marks (
  account_id INTEGER NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  folder TEXT NOT NULL,
  mark TEXT NOT NULL,
  behind TEXT,
  whole_at TIMESTAMPTZ NOT NULL,
  PRIMARY KEY (account_id, folder)
);
ALTER TABLE accounts ADD COLUMN fetch_after TIMESTAMPTZ;
`;

export const aFolderHasAMark: Migration = { id: '0026-a-folder-has-a-mark', sql };
