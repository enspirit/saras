// An organisation: a team's private space, what it has the AI do before a member replies, and the words its workflow is said in.
import type { WorkflowKey } from './workflow.ts';

/**
 * A thread is sorted, then a reply is written. Sorting is never the AI's: members do it. The
 * organisation chooses when the AI writes.
 *
 * Writing — when a proposal is written for the newest email of a thread in our camp:
 *   never    the AI writes nothing, and is asked nothing (decision 0087)
 *   none     on demand: when a member asks
 *   fetch    at fetch: it waits in saras, to review
 */
export const WRITING = ['never', 'none', 'fetch'] as const;
export type Writing = (typeof WRITING)[number];

/** The organisation as one of its members sees it. Its model and key are told to administrators only. */
export interface Organization {
  id: number;
  name: string;
  writing: Writing;
  /** The workflow its threads are shown in: the words of the steps and of the moves (workflow.ts). */
  workflow: WorkflowKey;
  /** Whether the emails saras archived in a mailbox are put back when nothing wants them archived any more (decision 0100): they are, until an administrator says otherwise. */
  putsBack: boolean;
  /** Whether its members may give an AI agent a key to one of their boards (decision 0160): not until an administrator says so. */
  boardKeys: boolean;
  /** Whether it starts: it was furnished never and has no mailbox, whoever's. Then, and only then, its administrator is asked what bothers them (decision 0137). */
  starting: boolean;
  model?: string;
  hasKey?: boolean;
}
