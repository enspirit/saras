// A board may split into sub-boards, one per value of an attribute, each shown as a list or a kanban (decision 0117): what it says
// of it is one column more, empty for every board there is. A server of the version before reads a board without it, and its form
// writes none: a board it changes keeps what this one said, since it does not name the column.
import type { Migration } from '../migrations.ts';

const sql = `
ALTER TABLE boards ADD COLUMN split_json TEXT;
`;

export const aBoardMaySplitIntoSubBoards: Migration = { id: '0049-a-board-may-split-into-sub-boards', sql };
