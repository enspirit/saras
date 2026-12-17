// Pure: what a rule is (decisions 0071, 0077). Its definition says everything of it: what happens to a thread for it to be asked,
// the step the thread must stand in, what else must be true of the thread, and what it then gives from what the organisation keeps
// for it. Asked when a thread starts or applied now to those that stand there, it is the same rule and says the same.
import type { Gives, LineEvent, RuleKind } from '../../../../shared/rule.ts';
import { FIRST_STEP } from '../../../../shared/workflow.ts';
import type { StepKey } from '../../../../shared/workflow.ts';
import { heldOnceGiven } from './given.ts';
import type { Held } from './given.ts';
import { lineSpeaking } from './sorting-lines.ts';
import type { LinesByDomain } from './sorting-lines.ts';

/**
 * What happens to a thread, for which a rule is asked: it starts, at a fetch; a member asks that the rule be applied now; or an email of
 * theirs joins it, at a fetch (decision 0096). Nothing else has a rule speak.
 */
export type RuleEvent = 'started' | 'requested' | 'replied';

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
  /** The step a thread stands in for the rule to speak of it when it starts or is applied now; of a reply, what it keeps says where. */
  from: StepKey;
  /** What else is true of a thread the rule speaks of. */
  when: (thread: Asked, event: RuleEvent) => boolean;
  /** What it gives the thread; nothing, when it says nothing of it. */
  gives: (thread: Asked, kept: Kept, event: RuleEvent) => Gives | undefined;
}

/**
 * What lines answer a thread on an event: of a reply of theirs, those on a reply and those on any email; of a thread that starts or
 * stands to sort, those on a thread that starts, but where we may have begun it or a member wrote in it; and those on any email, which
 * speak of who wrote it whoever began the thread, and of a thread a member wrote in, since it is to sort again (decision 0103).
 */
export const eventsOf = (thread: Asked, event: RuleEvent): LineEvent[] =>
  event === 'replied' ? ['reply', 'email'] : thread.answers || thread.written ? ['email'] : ['start', 'email'];

/**
 * The sorting lines: of a thread somebody else began, which stands in the source of the workflow, where nobody spoke of it yet, the most
 * precise line its sender, its subject and whether it is a newsletter meet says where it goes. Not of one whose first email answers an email saras does not hold: we may have
 * begun it. Not of one a member wrote a reply in, kept, leaving or left: that is a member's word, which a rule does not undo (decision 0071).
 * Of a reply of theirs, the most precise line on a reply that the email and the step of its thread meet: a member wrote that line to
 * say where such a thread goes, wherever a member had put it (decision 0096). A line on any email, on both (decision 0103).
 */
export const SORTING: Rule<LinesByDomain> = {
  kind: 'sorting',
  events: ['started', 'requested', 'replied'],
  from: FIRST_STEP,
  when: (thread) => !thread.us,
  gives: (thread, lines, event) => lineSpeaking(lines, thread.mailbox, thread, eventsOf(thread, event))?.gives,
};

/** The rules, in the order they are asked: the first that gives an attribute a value gives it. */
export const RULES = { sorting: SORTING } as const satisfies Record<RuleKind, Rule<never>>;

/**
 * What a rule gives a thread when something happens: nothing on an event it does not name, of a thread that stands elsewhere than where
 * it speaks, or of which its condition is not true. A reply is asked wherever its thread stands: what the rule keeps names the steps.
 */
export const saidBy = <Kept>(rule: Rule<Kept>, event: RuleEvent, thread: Asked, kept: Kept): Gives | undefined =>
  rule.events.includes(event) && (event === 'replied' || thread.status === rule.from) && rule.when(thread, event) ? rule.gives(thread, kept, event) : undefined;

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
