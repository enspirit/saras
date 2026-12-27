import type { BoardFilter } from '../../../shared/board.ts';

/** The key somebody asks with in place of a session, and what it opens: one board, for the member who made it. */
export interface Key {
  id: number;
  /** The agent it was given to, as its member calls it. */
  name: string;
  /** The board it opens, by its number, and as that board filters. */
  board: number;
  filter: BoardFilter;
  /** The attributes whose value it lets set, by their keys. */
  settable: string[];
}
