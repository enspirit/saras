// A key to one board: what a member gives an AI agent of theirs, which then reads the conversations of that board and
// proposes replies, and nothing else (decisions 0160, 0161).

/** How long a key may be good for, in days. */
export const KEY_DAYS_AT_MOST = 365;

/** Where a key stands: it opens its board; its time is up; or the filter of its board changed since its member last confirmed it, and it opens nothing until they do again. */
export type BoardKeyState = 'open' | 'expired' | 'paused';

/** A key as the member who made it sees it: never what opens. */
export interface BoardKey {
  id: number;
  /** The agent it was given to, as its member calls it. */
  name: string;
  /** The board it opens, by its number. */
  board: number;
  /** The attributes of the organisation whose value the agent may set, by their keys. */
  attributes: string[];
  state: BoardKeyState;
  createdAt: string;
  expiresAt: string;
  /** When the agent last used it, within a few minutes; none until it does. */
  usedAt: string | null;
}

/** What a member gives to make a key. */
export interface BoardKeyGiven {
  name: string;
  board: number;
  days: number;
  attributes: string[];
}

/** A key just made, with what opens: told once, here. */
export interface NewBoardKey {
  key: BoardKey;
  secret: string;
}
