// Pure: what a rule is (decisions 0071, 0077). Its definition says everything of it: what happens to a thread for it to be asked,
// the step the thread must stand in, what else must be true of the thread, and what it then gives from what the organisation keeps
// for it. Asked when a thread starts or applied now to those that stand there, it is the same rule and says the same.
import type { Gives, RuleKind } from '../../../../shared/rule.ts';
import { FIRST_STEP } from '../../../../shared/workflow.ts';
import type { StepKey } from '../../../../shared/workflow.ts';
import { lineSpeaking } from './senders.ts';
import type { Line } from './senders.ts';

/** What happens to a thread, for which a rule is asked: it starts. */
export type RuleEvent = 'started';

/** A thread as a rule reads it: its mailbox, the step it stands in, who wrote its first email, whether we did, and whether a reply is written in it. */
export interface Asked {
  mailbox: number;
  status: StepKey;
  fromAddr: string;
  ours: boolean;
  written: boolean;
}

/** A rule, of which `Kept` is what the organisation keeps for it: the lines of the senders. */
export interface Rule<Kept> {
  kind: RuleKind;
  /** What happens to a thread for the rule to be asked of it. */
  events: readonly RuleEvent[];
  /** The step a thread stands in for the rule to speak of it. */
  from: StepKey;
  /** What else is true of a thread the rule speaks of. */
  when: (thread: Asked) => boolean;
  /** What it gives the thread; nothing, when it says nothing of it. */
  gives: (thread: Asked, kept: Kept) => Gives | undefined;
}

/**
 * The senders: of a thread somebody else started, which stands in the source of the workflow, where nobody spoke of it yet,
 * the most precise line its sender meets says where it goes. Not of one a member writes a reply in: that is a member's word,
 * which a rule does not undo (decision 0071).
 */
export const SENDERS: Rule<Line[]> = {
  kind: 'senders',
  events: ['started'],
  from: FIRST_STEP,
  when: (thread) => !thread.ours && !thread.written,
  gives: (thread, lines) => lineSpeaking(lines, thread.mailbox, thread.fromAddr)?.gives,
};

/** What a rule gives a thread: nothing of one that stands elsewhere than where the rule speaks, or of which its condition is not true. */
export const saidBy = <Kept>(rule: Rule<Kept>, thread: Asked, kept: Kept): Gives | undefined =>
  thread.status === rule.from && rule.when(thread) ? rule.gives(thread, kept) : undefined;

/** The threads a rule moves when it is applied now, by the step it gives them: those it gives the step they stand in already are left out. */
export function movedBy<Kept>(rule: Rule<Kept>, threads: (Asked & { id: number })[], kept: Kept): Map<StepKey, number[]> {
  const moved = new Map<StepKey, number[]>();
  for (const thread of threads) {
    const status = saidBy(rule, thread, kept)?.status;
    if (status && status !== thread.status) moved.set(status, [...(moved.get(status) ?? []), thread.id]);
  }
  return moved;
}
