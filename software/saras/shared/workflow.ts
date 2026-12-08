// The workflow of a thread (decision 0041): its steps, whether a reply is possible in each, and the moves a member makes between them.
// Hardcoded for now; every organisation has this one. Nothing forbids a move: the moves are the natural ones, offered as buttons, and
// every other step is in a menu. A step's `replyable` says whether a reply can be written from it.
// The labels are translation keys (public/i18n/*/workflow.json); the server gives them to the interface with the values of "Stands in".

/** A step of a thread: its key, the name the server gives it, its colour, whether a reply can be written from it, and its icon (a glyph of the interface's icon font). */
export interface Step {
  key: string;
  label: string;
  color: 'purple' | 'green' | 'grey' | 'blue';
  replyable: boolean;
  icon: string;
}

/** A move a member makes from one step to another, as its button says it (a translation key). */
export interface Move {
  from: string;
  to: string;
  label: string;
}

export const STEPS: Step[] = [
  { key: 'sort', label: 'To sort', color: 'blue', replyable: true, icon: 'tag' },
  { key: 'todo', label: 'To reply', color: 'purple', replyable: true, icon: 'pen-line' },
  { key: 'sent', label: 'Replied', color: 'green', replyable: true, icon: 'reply' },
  { key: 'none', label: 'Solved', color: 'grey', replyable: false, icon: 'mail-check' },
  { key: 'ignored', label: 'Ignored', color: 'grey', replyable: false, icon: 'archive' },
];

export const MOVES: Move[] = [
  { from: 'sort', to: 'todo', label: 'workflow.markToReply' },
  { from: 'sort', to: 'none', label: 'workflow.markSolved' },
  { from: 'sort', to: 'ignored', label: 'workflow.ignore' },
  { from: 'todo', to: 'none', label: 'workflow.markSolved' },
  { from: 'sent', to: 'todo', label: 'workflow.backToReply' },
  { from: 'sent', to: 'none', label: 'workflow.markSolved' },
  { from: 'none', to: 'todo', label: 'workflow.backToReply' },
  { from: 'none', to: 'sent', label: 'workflow.backToReplied' },
  { from: 'ignored', to: 'sort', label: 'workflow.backToSort' },
];

/** The key of the step a thread stands in when no rule says otherwise. */
export const FIRST_STEP = STEPS[0]!.key;

/** Whether a key names a step of the workflow. */
export const isStep = (key: unknown): boolean => STEPS.some((step) => step.key === key);

/** Whether a reply can be written from a step. */
export const replyableFrom = (key: unknown): boolean => STEPS.find((step) => step.key === key)?.replyable ?? false;

/** The moves a step offers, in the order of the workflow. */
export const movesFrom = (key: string): Move[] => MOVES.filter((move) => move.from === key);
