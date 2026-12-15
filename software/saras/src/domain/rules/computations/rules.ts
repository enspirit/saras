// Pure: what a rule is (decisions 0071, 0077). Its definition says everything of it: what happens to a thread for it to be asked,
// the step the thread must stand in, what else must be true of the thread, and what it then gives from what the organisation keeps
// for it. Asked when a thread starts or applied now to those that stand there, it is the same rule and says the same.
import type { Gives, RuleKind } from '../../../../shared/rule.ts';
import { FIRST_STEP } from '../../../../shared/workflow.ts';
import type { StepKey } from '../../../../shared/workflow.ts';
import { heldOnceGiven } from './given.ts';
import type { Held } from './given.ts';
import { lineSpeaking } from './sorting-lines.ts';
import type { LinesByDomain } from './sorting-lines.ts';

/** What happens to a thread, for which a rule is asked: it starts, at a fetch; or a member asks that the rule be applied now. Nothing else has a rule speak. */
export type RuleEvent = 'started' | 'requested';

/**
 * A thread as a rule reads it: its mailbox, the step it stands in, who wrote its first email, its subject and whether it is a newsletter, whether that email is us (sides.ts),
 * whether it answers an email saras does not hold, so that who began the thread is not known, and whether a reply was written in it.
 */
export interface Asked {
  mailbox: number;
  status: StepKey;
  fromAddr: string;
  subject: string;
  newsletter: boolean;
  us: boolean;
  answers: boolean;
  written: boolean;
}

/** A rule, of which `Kept` is what the organisation keeps for it: the sorting lines. */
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
 * The sorting lines: of a thread somebody else began, which stands in the source of the workflow, where nobody spoke of it yet, the most
 * precise line its sender, its subject and whether it is a newsletter meet says where it goes. Not of one whose first email answers an email saras does not hold: we may have
 * begun it. Not of one a member wrote a reply in, kept, leaving or left: that is a member's word, which a rule does not undo (decision 0071).
 */
export const SORTING: Rule<LinesByDomain> = {
  kind: 'sorting',
  events: ['started', 'requested'],
  from: FIRST_STEP,
  when: (thread) => !thread.us && !thread.answers && !thread.written,
  gives: (thread, lines) => lineSpeaking(lines, thread.mailbox, thread)?.gives,
};

/** The rules, in the order they are asked: the first that gives an attribute a value gives it. */
export const RULES = { sorting: SORTING } as const satisfies Record<RuleKind, Rule<never>>;

/** What a rule gives a thread when something happens: nothing on an event it does not name, of a thread that stands elsewhere than where it speaks, or of which its condition is not true. */
export const saidBy = <Kept>(rule: Rule<Kept>, event: RuleEvent, thread: Asked, kept: Kept): Gives | undefined =>
  rule.events.includes(event) && thread.status === rule.from && rule.when(thread) ? rule.gives(thread, kept) : undefined;

/**
 * What the threads a rule changes something of hold once it is applied now, as a member asked: those it gives what they have
 * already, or only values a member gave them, are left out.
 */
export const givenNow = <Kept, T extends Asked & Held & { id: number }>(rule: Rule<Kept>, threads: T[], kept: Kept): { thread: T; held: Held }[] =>
  threads.flatMap((thread) => {
    const gives = saidBy(rule, 'requested', thread, kept);
    const held = gives && heldOnceGiven(thread, gives, rule.kind);
    return held ? [{ thread, held }] : [];
  });
