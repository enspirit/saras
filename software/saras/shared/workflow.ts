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

/**
 * What a step is to the workflow, whatever it is called (decision 0074):
 *   source  where a thread starts, and stands until somebody speaks of it: to sort
 *   active  somebody's turn: in our camp, in their camp
 *   done    where a thread ends on the path: solved
 *   sink    where a thread is put away, off the path: archived, and one day spam or ignored
 * What a step allows follows from its kind, and from nothing else: whether a reply is written from it (`replies`), whether the
 * path of a thread draws it (`onPath`), where a thread starts (`FIRST_STEP`), what a rule may give (`givenByRule`).
 */
export const STEP_KINDS = ['source', 'active', 'done', 'sink'] as const;
export type StepKind = (typeof STEP_KINDS)[number];

/** A step of a thread: its key, what it is to the workflow, the name the server gives it, the colour it starts with and its icon (a glyph of the interface). */
export interface Step {
  key: StepKey;
  kind: StepKind;
  label: string;
  color: 'purple' | 'green' | 'grey' | 'blue';
  icon: string;
}

/** A move a member makes from one step to another, as its button says it (a translation key). */
export interface Move {
  from: StepKey;
  to: StepKey;
  label: string;
}

export const STEPS: Step[] = [
  { key: 'sort', kind: 'source', label: 'To sort', color: 'blue', icon: 'tag' },
  { key: 'todo', kind: 'active', label: 'In our camp', color: 'purple', icon: 'inbox' },
  { key: 'sent', kind: 'active', label: 'In their camp', color: 'green', icon: 'timer' },
  { key: 'none', kind: 'done', label: 'Solved', color: 'grey', icon: 'mail-check' },
  { key: 'ignored', kind: 'sink', label: 'Archived', color: 'grey', icon: 'archive' },
];

/** Whether a reply is written from a step: from where a thread is still open, and not from where it ended or was put away (decision 0068). */
export const replies = ({ kind }: Step): boolean => kind === 'source' || kind === 'active';

/** Whether the path of a thread draws a step: all but those that put a thread away, which its menu holds (decision 0058). */
export const onPath = ({ kind }: Step): boolean => kind !== 'sink';

/** The steps that put a thread away, in the order of the workflow. */
export const SINKS: Step[] = STEPS.filter((step) => step.kind === 'sink');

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

/** The step a thread starts in: the source of the workflow. */
export const FIRST_STEP: StepKey = STEPS.find((step) => step.kind === 'source')!.key;

/** Whether a key names a step of the workflow. */
export const isStep = (key: unknown): key is StepKey => STEP_KEYS.includes(key as StepKey);

/** The step a key names. */
export const stepOf = (key: StepKey): Step => STEPS.find((step) => step.key === key)!;

/** Whether a reply can be written from a step. */
export const replyableFrom = (key: unknown): boolean => isStep(key) && replies(stepOf(key));

/** Whether a rule may give a step to a thread that starts: any but the source, where a thread nobody spoke of stands (decision 0071). */
export const givenByRule = (key: unknown): key is StepKey => isStep(key) && stepOf(key).kind !== 'source';

/** The moves a step offers, in the order of the workflow. */
export const movesFrom = (key: StepKey): Move[] => MOVES.filter((move) => move.from === key);

/** Which way a step lies for a thread: the step it stands in, one before it in the order of the workflow, or one after it. */
export type Way = 'here' | 'back' | 'forward';

/** A step as the path of a thread says it: which way it lies, whether the path draws it or leaves it to its menu, and what the natural move that leads to it says (a translation key), when there is one. */
export interface StepOnPath {
  key: StepKey;
  way: Way;
  onPath: boolean;
  move?: string;
}

/** Which way the step at a place lies from the one at another. */
const wayOf = (place: number, from: number): Way => (place === from ? 'here' : place < from ? 'back' : 'forward');

/** The path of a thread that stands in a step: every step in the order of the workflow, each with the way it lies and the natural move that leads to it. */
export function pathFrom(key: StepKey): StepOnPath[] {
  const from = STEP_KEYS.indexOf(key);
  const moves = movesFrom(key);
  return STEPS.map((step, place) => ({ key: step.key, way: wayOf(place, from), onPath: onPath(step), move: moves.find((move) => move.to === step.key)?.label }));
}
