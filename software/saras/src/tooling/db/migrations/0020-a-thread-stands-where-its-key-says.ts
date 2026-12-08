// A thread stands in the key of a value of "Stands in", and nothing else (decision 0041): the keys
// of the four values every organisation has, which the attributes name. Until now a thread was
// kept as an email status, needs_reply or no_reply, and the server translated the value of an
// organisation's rule and of the interface into it. Those two are renamed to their keys (todo,
// none); the check lists the four keys.
//
// No value is lost: each thread keeps the step it stands in, under its key.
import type { Migration } from '../migrations.ts';

const sql = `
ALTER TABLE threads DROP CONSTRAINT IF EXISTS threads_status_check;
UPDATE threads SET status = 'todo' WHERE status = 'needs_reply';
UPDATE threads SET status = 'none' WHERE status = 'no_reply';
ALTER TABLE threads ALTER COLUMN status SET DEFAULT 'todo';
ALTER TABLE threads ADD CONSTRAINT threads_status_check CHECK (status IN ('todo', 'none', 'sent', 'ignored'));
`;

export const aThreadStandsWhereItsKeySays: Migration = { id: '0020-a-thread-stands-where-its-key-says', sql };
