// The workflow of a thread (decisions 0041 and 0050): the steps it stands in, named by whose turn it is (ours, theirs) and not by
// what was written, and whether a reply can be written in each (in all but those that put a thread away: decision 0068). The keys are older than
// the names: `ours` is our camp, `waiting` theirs, `closed` solved, `dropped` set aside. One workflow, the same for every organisation. A thread starts in the first step and moves only when a member
// says so, to any step: no move is forbidden, and none is put forward over another (decision 0130).
//
// An organisation chooses the words its workflow is said in (decision 0066): the steps and what each allows are the
// same under every one of them.

/** The steps, in the order of the workflow: the first is where a thread starts. */
export const STEP_KEYS = ['sort', 'ours', 'waiting', 'closed', 'dropped'] as const;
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

export const STEPS: Step[] = [
  { key: 'sort', kind: 'source', label: 'To sort', color: 'blue', icon: 'tag' },
  { key: 'ours', kind: 'active', label: 'In our camp', color: 'purple', icon: 'inbox' },
  { key: 'waiting', kind: 'active', label: 'In their camp', color: 'green', icon: 'timer' },
  { key: 'closed', kind: 'done', label: 'Solved', color: 'grey', icon: 'mail-check' },
  { key: 'dropped', kind: 'sink', label: 'Set aside', color: 'grey', icon: 'archive' },
];

/** Whether a reply is written from a step: from where a thread is still open, and not from where it ended or was put away (decision 0068). */
export const replies = ({ kind }: Step): boolean => kind === 'source' || kind === 'active';

/** Whether the path of a thread draws a step: all but those that put a thread away, which its menu holds (decision 0058). */
export const onPath = ({ kind }: Step): boolean => kind !== 'sink';

/** The steps that put a thread away, in the order of the workflow. */
export const SINKS: Step[] = STEPS.filter((step) => step.kind === 'sink');

/** The workflows an organisation chooses among: the same steps, said in other words. The first is the one an organisation starts with. */
export const WORKFLOW_KEYS = ['camps', 'inbox', 'desk', 'tasks'] as const;
export type WorkflowKey = (typeof WORKFLOW_KEYS)[number];

/** A workflow as it is offered: its key, and its name (a translation key). */
export const WORKFLOWS: { key: WorkflowKey; label: string }[] = [
  { key: 'camps', label: 'workflow.name.camps' },
  { key: 'inbox', label: 'workflow.name.inbox' },
  { key: 'desk', label: 'workflow.name.desk' },
  { key: 'tasks', label: 'workflow.name.tasks' },
];

/** Whether a key names a workflow. */
export const isWorkflow = (key: unknown): key is WorkflowKey => WORKFLOW_KEYS.includes(key as WorkflowKey);

/** The step a thread starts in: the source of the workflow. */
export const FIRST_STEP: StepKey = STEPS.find((step) => step.kind === 'source')!.key;

/** Whether a key names a step of the workflow. */
export const isStep = (key: unknown): key is StepKey => STEP_KEYS.includes(key as StepKey);

/** The keys of the steps before they were named by what they are (decision 0131): what a browser kept may still say them. */
const RENAMED: Record<string, StepKey> = { todo: 'ours', sent: 'waiting', none: 'closed', ignored: 'dropped' };

/** A key as it is named today: an old key of a step is its new one, anything else stays as it is. */
export const keyNow = (key: string): string => RENAMED[key] ?? key;

/** The step a key names. */
export const stepOf = (key: StepKey): Step => STEPS.find((step) => step.key === key)!;

/** Whether a reply can be written from a step. */
export const replyableFrom = (key: unknown): boolean => isStep(key) && replies(stepOf(key));

/** Whether a rule may give a step to a thread that starts: any but the source, where a thread nobody spoke of stands (decision 0071). */
export const givenByRule = (key: unknown): key is StepKey => isStep(key) && stepOf(key).kind !== 'source';

/** A step as the path of a thread says it: whether the thread stands in it, and whether the path draws it or leaves it to its menu. */
export interface StepOnPath {
  key: StepKey;
  here: boolean;
  onPath: boolean;
}

/** The path of a thread that stands in a step: every step in the order of the workflow. */
export const pathFrom = (key: StepKey): StepOnPath[] => STEPS.map((step) => ({ key: step.key, here: step.key === key, onPath: onPath(step) }));
