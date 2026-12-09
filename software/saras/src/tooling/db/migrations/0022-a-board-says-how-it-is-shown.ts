// A board says how it shows its threads: as a list, or as a kanban (decision 0047). The boards made
// so far were lists, seen as a kanban by a switch of the screen that nothing kept: they stay lists.
import type { Migration } from '../migrations.ts';

const sql = `
ALTER TABLE boards ADD COLUMN mode TEXT NOT NULL DEFAULT 'list' CHECK (mode IN ('list', 'kanban'));
`;

export const aBoardSaysHowItIsShown: Migration = { id: '0022-a-board-says-how-it-is-shown', sql };
