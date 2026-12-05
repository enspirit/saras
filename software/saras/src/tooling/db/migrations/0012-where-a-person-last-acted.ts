// A person who is a member of several organisations signs in where they last acted: a
// membership says when its person last chose to act in it, and nothing until they do. The
// version before this one neither reads nor writes the column: it opens a session in the
// person's oldest organisation.
import type { Migration } from '../migrations.ts';

const sql = `
ALTER TABLE memberships ADD COLUMN acted_at TIMESTAMPTZ;
`;

export const whereAPersonLastActed: Migration = { id: '0012-where-a-person-last-acted', sql };
