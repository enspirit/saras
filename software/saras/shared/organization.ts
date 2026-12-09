// An organisation: a team's private space, and what it has the AI do before a member replies.

/**
 * A thread is sorted, then a reply is written. Sorting is never the AI's: members do it. The
 * organisation chooses when the AI writes.
 *
 * Writing — when a proposal is written for the newest email of a thread in our camp:
 *   none     on demand: when a member asks
 *   fetch    at fetch: it waits in saras, to review
 */
export const WRITING = ['none', 'fetch'] as const;
export type Writing = (typeof WRITING)[number];

/** The organisation as one of its members sees it. Its model and key are told to administrators only. */
export interface Organization {
  id: number;
  name: string;
  writing: Writing;
  model?: string;
  hasKey?: boolean;
}
