// A key opens one board to an AI agent of a member (decision 0160). Only the hash of what opens is kept. A key says the filter its
// board had when its member made or last confirmed it: it opens nothing while the board has another. It goes with its board, and
// with the membership of its member. An organisation says whether its members make any: none does until an administrator says so. A
// server of the version before reads none of this, and answers no agent.
import type { Migration } from '../migrations.ts';

const sql = `
ALTER TABLE organizations ADD COLUMN board_keys BOOLEAN NOT NULL DEFAULT false;
CREATE TABLE board_keys (
  id SERIAL PRIMARY KEY,
  org_id INTEGER NOT NULL,
  user_id INTEGER NOT NULL,
  board_id INTEGER NOT NULL REFERENCES boards(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  token_hash TEXT NOT NULL UNIQUE,
  filter_json TEXT NOT NULL,
  settable_json TEXT NOT NULL DEFAULT '[]',
  expires_at TIMESTAMPTZ NOT NULL,
  used_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  FOREIGN KEY (user_id, org_id) REFERENCES memberships (user_id, org_id) ON DELETE CASCADE
);
CREATE INDEX board_keys_of_member ON board_keys (user_id, org_id);
CREATE INDEX board_keys_of_board ON board_keys (board_id);
`;

export const aKeyOpensOneBoard: Migration = { id: '0061-a-key-opens-one-board', sql };
