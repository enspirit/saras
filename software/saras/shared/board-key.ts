// A key to one board: what a member gives an AI agent of theirs, which then reads the conversations of that board and
// proposes replies, and nothing else (decision 0160). And what such an agent is told, short enough for it to read.
import type { Address, Attachment } from './email.ts';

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

/** What the agent is told of the board its key opens, and of what it may set there: each attribute with the labels of its values. */
export interface DelegatedBoard {
  board: string;
  expiresAt: string;
  maySet: { key: string; name: string; values: string[] }[];
}

/** What waits, or was last written, in answer to a conversation. */
export type DelegatedReply = 'draft' | 'leaving' | 'sent' | 'proposed';

/** A conversation as a line of the list an agent reads. */
export interface DelegatedConversation {
  id: number;
  title: string;
  from: Address;
  /** When it was last written in. */
  date: string;
  /** Whether we wrote last in it. */
  lastIsOurs: boolean;
  emails: number;
  /** Where it stands: a step of the workflow, by its key. */
  step: string;
  /** Its values for the attributes of the organisation, label by name. */
  values: Record<string, string>;
  reply: DelegatedReply | null;
  excerpt: string;
}

/** The conversations of the board, the most recent first, and how many it holds. */
export interface DelegatedConversations {
  conversations: DelegatedConversation[];
  total: number;
}

/** An email of a conversation, as an agent reads it: its text, without the earlier emails it repeats unless they are asked for. */
export interface DelegatedEmail {
  id: number;
  from: Address;
  to: Address[];
  cc: Address[];
  date: string;
  ours: boolean;
  text: string;
  /** Whether text was left out: earlier emails repeated under it, or what is past the length told. */
  shortened: boolean;
  /** Its files, each named by its place, from 0. */
  files: Attachment[];
}

/** A conversation read whole, the oldest email first. */
export interface DelegatedConversationRead extends Omit<DelegatedConversation, 'emails' | 'excerpt'> {
  emails: DelegatedEmail[];
}
