// A session's token, the cookie of a browser, is kept as its hash, as invitations and password
// resets already are: a read of the table is not a set of signed-in browsers. Each session has
// a number of its own, which the version before this one still uses; the sessions it opened
// keep their id, which was their token, and get the hash of it here, so they stay open. The
// version before this one neither reads nor writes token_hash: its sessions are looked up by id.
// A later migration will clear the tokens the ids still carry, once no version before this one
// is left, and the sessions of thirty days have run out.
import type { Migration } from '../migrations.ts';

const sql = `
ALTER TABLE sessions ADD COLUMN IF NOT EXISTS token_hash TEXT;
UPDATE sessions SET token_hash = encode(sha256(convert_to(id, 'UTF8')), 'hex') WHERE token_hash IS NULL;
CREATE UNIQUE INDEX IF NOT EXISTS sessions_token_hash ON sessions (token_hash);
`;

export const aSessionKeepsAHashOfItsToken: Migration = { id: '0014-a-session-keeps-a-hash-of-its-token', sql };
