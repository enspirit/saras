// The workflow of a thread (decision 0041): the steps it stands in, whether a reply can be written in each, and the moves a member
// makes between them. One workflow, the same for every organisation. A thread starts in the first step and moves only when a member
// says so: nothing forbids a move, the moves named here are the natural ones, offered as buttons on a thread; the list of threads
// offers every other step too, for those ticked.

/** The steps, in the order of the workflow: the first is where a thread starts. */
export const STEP_KEYS = ['sort', 'todo', 'sent', 'none', 'ignored'] as const;
export type StepKey = (typeof STEP_KEYS)[number];

/** A step of a thread: its key, the name the server gives it, the colour it starts with, whether a reply can be written from it, and its icon (a glyph of the interface). */
export interface Step {
  key: StepKey;
  label: string;
  color: 'purple' | 'green' | 'grey' | 'blue';
  replyable: boolean;
  icon: string;
}

/** A move a member makes from one step to another, as its button says it (a translation key). */
export interface Move {
  from: StepKey;
  to: StepKey;
  label: string;
}

export const STEPS: Step[] = [
  { key: 'sort', label: 'To sort', color: 'blue', replyable: false, icon: 'tag' },
  { key: 'todo', label: 'To reply', color: 'purple', replyable: true, icon: 'pen-line' },
  { key: 'sent', label: 'Replied', color: 'green', replyable: true, icon: 'reply' },
  { key: 'none', label: 'Solved', color: 'grey', replyable: false, icon: 'mail-check' },
  { key: 'ignored', label: 'Ignored', color: 'grey', replyable: false, icon: 'archive' },
];

export const MOVES: Move[] = [
  { from: 'sort', to: 'todo', label: 'workflow.markToReply' },
  { from: 'sort', to: 'none', label: 'workflow.markSolved' },
  { from: 'sort', to: 'ignored', label: 'workflow.ignore' },
  { from: 'todo', to: 'sent', label: 'workflow.markReplied' },
  { from: 'todo', to: 'none', label: 'workflow.markSolved' },
  { from: 'sent', to: 'todo', label: 'workflow.backToReply' },
  { from: 'sent', to: 'none', label: 'workflow.markSolved' },
  { from: 'none', to: 'todo', label: 'workflow.backToReply' },
  { from: 'ignored', to: 'sort', label: 'workflow.backToSort' },
];

/** The step a thread starts in. */
export const FIRST_STEP: StepKey = STEP_KEYS[0];

/** Whether a key names a step of the workflow. */
export const isStep = (key: unknown): key is StepKey => STEP_KEYS.includes(key as StepKey);

/** The step a key names. */
export const stepOf = (key: StepKey): Step => STEPS.find((step) => step.key === key)!;

/** Whether a reply can be written from a step. */
export const replyableFrom = (key: unknown): boolean => isStep(key) && stepOf(key).replyable;

/** The moves a step offers, in the order of the workflow. */
export const movesFrom = (key: StepKey): Move[] => MOVES.filter((move) => move.from === key);
