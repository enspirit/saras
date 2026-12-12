// Pure: what the rules of an organisation give the threads a batch of emails starts (decision 0071). The event is `started`: a
// thread starts with the first email of the batch that has its key, and the rules are asked of that one. Only the senders speak yet,
// as their definition says (rules.ts).
import type { RuleKind } from '../../../../shared/rule.ts';
import type { StepKey } from '../../../../shared/workflow.ts';
import type { Placed } from '../../emails/computations/threads.ts';
import { FIRST_STEP } from '../../../../shared/workflow.ts';
import { SENDERS, saidBy } from './rules.ts';
import type { Line } from './senders.ts';

/** A thread to start, by its key: where a rule puts it and which rule, or nothing of either, and it is to sort. */
export interface Starting {
  key: string;
  status?: StepKey;
  rule?: RuleKind;
}

/** The threads a batch starts, each once, in the order of the batch: what the senders say of the email that starts each. */
export function startingBy(emails: { fromAddr: string }[], placed: Placed[], mailbox: number, lines: Line[]): Starting[] {
  const starting = new Map<string, Starting>();
  placed.forEach(({ key }, i) => {
    if (key === undefined || starting.has(key)) return;
    // A thread starts in the source of the workflow, and a batch that starts threads is of emails received: none is ours, and no reply is written yet.
    const given = saidBy(SENDERS, { mailbox, status: FIRST_STEP, fromAddr: emails[i]!.fromAddr, ours: false, written: false }, lines);
    starting.set(key, given ? { key, status: given.status, rule: SENDERS.kind } : { key });
  });
  return [...starting.values()];
}
