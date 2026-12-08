// A thread starts in To sort, the first step of the workflow (decision 0041): where no rule says where a thread stands. The steps
// the database accepts gain sort, and a thread that is created without a step stands in it. The threads kept before keep their step.
import type { Migration } from '../migrations.ts';

const sql = `
ALTER TABLE threads DROP CONSTRAINT IF EXISTS threads_status_check;
ALTER TABLE threads ADD CONSTRAINT threads_status_check CHECK (status IN ('sort', 'todo', 'none', 'sent', 'ignored'));
ALTER TABLE threads ALTER COLUMN status SET DEFAULT 'sort';
`;

export const aThreadStartsToSort: Migration = { id: '0021-a-thread-starts-to-sort', sql };
