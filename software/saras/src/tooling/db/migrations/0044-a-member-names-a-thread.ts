// A member may give a thread a title of their own, which saras shows in the place of the subject of
// its first email: none until one does. Nothing of its emails changes, nor what a reply says. The
// version before this one neither reads nor writes the column.
import type { Migration } from '../migrations.ts';

const sql = `
ALTER TABLE threads ADD COLUMN title TEXT;
`;

export const aMemberNamesAThread: Migration = { id: '0044-a-member-names-a-thread', sql };
