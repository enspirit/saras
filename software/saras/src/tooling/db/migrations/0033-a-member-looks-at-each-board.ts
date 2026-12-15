// Where a member looked in an organisation, by place (decision 0086): the process, and each board
// they kept, with when they last looked at it and when their last visit to it ended. It is kept as
// the order of their boards is, as JSON beside the member, and starts from when they last looked at
// saras (0032), which a server of the version before goes on writing in `looked_at` and this one
// reads no more: the column goes once no such server runs.
import type { Migration } from '../migrations.ts';

const sql = `
ALTER TABLE memberships ADD COLUMN looks_json TEXT NOT NULL DEFAULT '{}';
UPDATE memberships SET looks_json = jsonb_build_object('process', jsonb_build_object('at', to_char(looked_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'), 'since', NULL))::text
  WHERE looked_at IS NOT NULL;
`;

export const aMemberLooksAtEachBoard: Migration = { id: '0033-a-member-looks-at-each-board', sql };
