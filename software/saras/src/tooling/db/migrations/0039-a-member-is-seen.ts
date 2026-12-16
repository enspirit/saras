// A membership says when its person was last seen acting in it (decision 0095): every request of
// a session touches the membership it acts in, a few minutes apart at most. Who chose to act
// there last, which says where a person signs in, is another column (0012): it is taken as the
// last sight known. The version before this one neither reads nor writes the column.
import type { Migration } from '../migrations.ts';

const sql = `
ALTER TABLE memberships ADD COLUMN seen_at TIMESTAMPTZ;
UPDATE memberships SET seen_at = acted_at;
`;

export const aMemberIsSeen: Migration = { id: '0039-a-member-is-seen', sql };
