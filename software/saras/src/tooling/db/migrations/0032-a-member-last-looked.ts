// When a member last looked at saras in an organisation (decision 0083): what a board highlights by
// default is what changed since then, once they come back after a while away. A server of the
// version before neither reads nor writes it.
import type { Migration } from '../migrations.ts';

const sql = `
ALTER TABLE memberships ADD COLUMN looked_at TIMESTAMPTZ;
`;

export const aMemberLastLooked: Migration = { id: '0032-a-member-last-looked', sql };
