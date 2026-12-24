// A thread says which sorting line gave it what it holds, and no longer only that one did (decision 0156): by the key of an attribute,
// the step among them, the number of the line. It is read only where the thread still says a rule gave that, so that what clears a
// step or a value need not clear it. No reference to `sorting_lines`: a line taken away leaves its number, which says that there was
// one. Nothing is known of the threads sorted before; a server of the version before neither reads nor writes it.
import type { Migration } from '../migrations.ts';

const sql = `
ALTER TABLE threads ADD COLUMN lines_json TEXT NOT NULL DEFAULT '{}';
`;

export const aThreadSaysWhichLineSortedIt: Migration = { id: '0057-a-thread-says-which-line-sorted-it', sql };
