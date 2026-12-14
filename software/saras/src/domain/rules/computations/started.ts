// Pure: what the rules of an organisation give the threads a batch of emails starts (decision 0071). The event is `started`: a
// thread starts with the first email of the batch that has its key, and the rules are asked of that one, in their order; the first
// that gives a thread its step gives it.
import type { RuleKind } from '../../../../shared/rule.ts';
import type { StepKey } from '../../../../shared/workflow.ts';
import type { Placed, Starting } from '../../emails/computations/threads.ts';
import { FIRST_STEP } from '../../../../shared/workflow.ts';
import type { Asked } from './rules.ts';

/** What one rule says of a thread that starts: the step it gives, by its kind; nothing, when it says nothing. */
export type AskedAtStart = (thread: Asked) => { status: StepKey; rule: RuleKind } | undefined;

/**
 * The threads a batch starts, each once, in the order of the batch: what the rules say of the email that starts each. A thread starts
 * in the source of the workflow, and a batch that starts threads is of emails received: none is us (sides.ts: a received copy is us
 * once what it copies is kept, and then it joins that thread), and no reply is written yet. Its first email may answer an
 * email saras does not hold.
 */
export function startingBy(emails: { fromAddr: string; inReplyTo: string }[], placed: Placed[], mailbox: number, rules: AskedAtStart[]): Starting[] {
  const starting = new Map<string, Starting>();
  placed.forEach(({ key }, i) => {
    if (key === undefined || starting.has(key)) return;
    const { fromAddr, inReplyTo } = emails[i]!;
    const thread: Asked = { mailbox, status: FIRST_STEP, fromAddr, us: false, answers: inReplyTo !== '', written: false };
    const given = rules.map((asked) => asked(thread)).find(Boolean);
    starting.set(key, given ? { key, ...given } : { key });
  });
  return [...starting.values()];
}
