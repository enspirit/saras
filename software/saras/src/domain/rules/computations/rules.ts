// Pure: what a rule is (decisions 0071, 0077, 0126). Its definition says everything of it: what happens to a thread for it to be asked,
// the step the thread must stand in, what else must be true of the thread, and what it then gives from what the organisation keeps
// for it. Asked when a thread starts or applied now to those that stand there, it is the same rule and says the same.
import type { Gives, RuleKind } from '../../../../shared/rule.ts';
import { FIRST_STEP } from '../../../../shared/workflow.ts';
import type { StepKey } from '../../../../shared/workflow.ts';
import { heldOnceGiven } from './given.ts';
import type { Held } from './given.ts';
import { lineSpeaking } from './sorting-lines.ts';
import type { LinesByDomain } from './sorting-lines.ts';

/**
 * What happens to a thread, for which a rule is asked: it starts, at a fetch; or a member asks that the rule be applied now. Nothing
 * else has a line on a conversation that starts speak (decision 0126).
 */
export type RuleEvent = 'started' | 'requested';

/**
 * A thread as a rule reads it: its mailbox, the step it stands in, who wrote its first email, its subject and whether it is a newsletter, whether that email is us (sides.ts),
 * whether it answers an email saras does not hold, so that who began the thread is not known, and whether a reply was written in it.
 * Of a reply, the email is the one that joins it.
 */
export interface Asked {
  mailbox: number;
  status: StepKey;
  fromAddr: string;
  subject: string;
  /** The addresses its first email was sent to, in To and in Cc; not said, none. */
  recipients?: string[];
  newsletter: boolean;
  /** Whether a machine sent its first email; not said, it did not. */
  machine?: boolean;
  us: boolean;
  answers: boolean;
  written: boolean;
  /** Whether an email of it is not read yet; not said, none is. */
  unread?: boolean;
  /** Whether its newest email is ours; not said, it is theirs. */
  oursLast?: boolean;
  /** Whether its first email carries a file, and, of one that starts, when it is dated (decision 0154); not said, it carries none. */
  files?: boolean;
  arrived?: string;
}

/** A rule, of which `Kept` is what the organisation keeps for it: the sorting lines. */
export interface Rule<Kept> {
  kind: RuleKind;
  /** What happens to a thread for the rule to be asked of it. */
  events: readonly RuleEvent[];
  /** The step a thread stands in for the rule to speak of it when it starts or is applied now. */
  from: StepKey;
  /** What else is true of a thread the rule speaks of. */
  when: (thread: Asked, event: RuleEvent) => boolean;
  /** What it gives the thread; nothing, when it says nothing of it. */
  gives: (thread: Asked, kept: Kept, event: RuleEvent) => Gives | undefined;
}

/**
 * The sorting lines: of a conversation that stands in the source of the workflow, where nobody spoke of it yet, the most precise line on
 * a conversation that starts its sender, its subject and whether it is a newsletter meet says where it goes, whoever wrote its first
 * email, one that answers an email saras does not hold included (decision 0126). Not of one we began, nor of one a member wrote a reply
 * in, kept, leaving or left: that is a member's word, which a rule does not undo (decision 0071).
 */
export const SORTING: Rule<LinesByDomain> = {
  kind: 'sorting',
  events: ['started', 'requested'],
  from: FIRST_STEP,
  when: (thread) => !thread.us && !thread.written,
  gives: (thread, lines) => lineSpeaking(lines, thread.mailbox, thread)?.gives,
};

/**
 * The welcome (decision 0142): of a conversation still to sort once the sorting lines spoke, when an organisation gets started or
 * starts again, who wrote last says whose turn it is: ours, and it is in their camp; theirs, and it is in ours. One that holds an
 * email nobody read stays to sort, and so does one a member wrote a reply in. It keeps nothing, is asked of no thread that starts,
 * and only when it is applied now: what arrives afterwards is the sorting lines' alone.
 */
export const WELCOME: Rule<null> = {
  kind: 'welcome',
  events: ['requested'],
  from: FIRST_STEP,
  when: (thread) => !thread.written && !thread.unread,
  gives: (thread) => ({ status: thread.oursLast ? 'waiting' : 'ours' }),
};

/** The rules, in the order they are asked: the first that gives an attribute a value gives it. */
export const RULES = { sorting: SORTING, welcome: WELCOME } as const satisfies Record<RuleKind, Rule<never>>;

/**
 * What a rule gives a thread when something happens: nothing on an event it does not name, of a thread that stands elsewhere than where
 * it speaks, or of which its condition is not true.
 */
export const saidBy = <Kept>(rule: Rule<Kept>, event: RuleEvent, thread: Asked, kept: Kept): Gives | undefined =>
  rule.events.includes(event) && thread.status === rule.from && rule.when(thread, event) ? rule.gives(thread, kept, event) : undefined;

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
