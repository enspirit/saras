// The workflow of a thread (decisions 0041 and 0050): the steps it stands in, named by whose turn it is (ours, theirs) and not by
// what was written, whether a reply can be written in each (in all but those that put a thread away: decision 0068), and the moves a member makes between them. The keys are older than
// the names: `todo` is our camp, `sent` theirs, `none` solved, `ignored` archived. One workflow, the same for every organisation. A thread starts in the first step and moves only when a member
// says so: nothing forbids a move, the moves named here are the natural ones, offered as buttons on a thread; the list of threads
// offers every other step too, for those ticked.
//
// An organisation chooses the words its workflow is said in (decision 0066): the steps, what each allows and the moves are the
// same under every one of them.

/** The steps, in the order of the workflow: the first is where a thread starts. */
export const STEP_KEYS = ['sort', 'todo', 'sent', 'none', 'ignored'] as const;
export type StepKey = (typeof STEP_KEYS)[number];

/** A step of a thread: its key, the name the server gives it, the colour it starts with, whether a reply can be written from it, its icon (a glyph of the interface),
 * and whether it is shown on the path of a thread: a step that leaves the path (archived) is not, and is reached by the menu of the path (decision 0058). */
export interface Step {
  key: StepKey;
  label: string;
  color: 'purple' | 'green' | 'grey' | 'blue';
  replyable: boolean;
  icon: string;
  shown: boolean;
}

/** A move a member makes from one step to another, as its button says it (a translation key). */
export interface Move {
  from: StepKey;
  to: StepKey;
  label: string;
}

export const STEPS: Step[] = [
  { key: 'sort', label: 'To sort', color: 'blue', replyable: true, icon: 'tag', shown: true },
  { key: 'todo', label: 'In our camp', color: 'purple', replyable: true, icon: 'inbox', shown: true },
  { key: 'sent', label: 'In their camp', color: 'green', replyable: true, icon: 'timer', shown: true },
  { key: 'none', label: 'Solved', color: 'grey', replyable: false, icon: 'mail-check', shown: true },
  { key: 'ignored', label: 'Archived', color: 'grey', replyable: false, icon: 'archive', shown: false },
];

export const MOVES: Move[] = [
  { from: 'sort', to: 'todo', label: 'workflow.toOurCamp' },
  { from: 'sort', to: 'none', label: 'workflow.markSolved' },
  { from: 'sort', to: 'ignored', label: 'workflow.archive' },
  { from: 'todo', to: 'sent', label: 'workflow.toTheirCamp' },
  { from: 'todo', to: 'none', label: 'workflow.markSolved' },
  { from: 'sent', to: 'todo', label: 'workflow.backToOurCamp' },
  { from: 'sent', to: 'none', label: 'workflow.markSolved' },
  { from: 'none', to: 'todo', label: 'workflow.backToOurCamp' },
  { from: 'ignored', to: 'sort', label: 'workflow.backToSort' },
];

/** The workflows an organisation chooses among: the same steps and the same moves, said in other words. The first is the one an organisation starts with. */
export const WORKFLOW_KEYS = ['camps', 'desk', 'tasks'] as const;
export type WorkflowKey = (typeof WORKFLOW_KEYS)[number];

/** A workflow as it is offered: its key, and its name (a translation key). */
export const WORKFLOWS: { key: WorkflowKey; label: string }[] = [
  { key: 'camps', label: 'workflow.name.camps' },
  { key: 'desk', label: 'workflow.name.desk' },
  { key: 'tasks', label: 'workflow.name.tasks' },
];

/** Whether a key names a workflow. */
export const isWorkflow = (key: unknown): key is WorkflowKey => WORKFLOW_KEYS.includes(key as WorkflowKey);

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

/** Which way a step lies for a thread: the step it stands in, one before it in the order of the workflow, or one after it. */
export type Way = 'here' | 'back' | 'forward';

/** A step as the path of a thread says it: which way it lies, whether the path shows it, and what the natural move that leads to it says (a translation key), when there is one. */
export interface StepOnPath {
  key: StepKey;
  way: Way;
  shown: boolean;
  move?: string;
}

/** Which way the step at a place lies from the one at another. */
const wayOf = (place: number, from: number): Way => (place === from ? 'here' : place < from ? 'back' : 'forward');

/** The path of a thread that stands in a step: every step in the order of the workflow, each with the way it lies and the natural move that leads to it. */
export function pathFrom(key: StepKey): StepOnPath[] {
  const from = STEP_KEYS.indexOf(key);
  const moves = movesFrom(key);
  return STEPS.map((step, place) => ({ key: step.key, way: wayOf(place, from), shown: step.shown, move: moves.find((move) => move.to === step.key)?.label }));
}
