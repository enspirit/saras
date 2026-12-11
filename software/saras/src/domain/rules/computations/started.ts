// Pure: what the rules of an organisation give the threads a batch of emails starts (decision 0071). The event is `started`: a
// thread starts with the first email of the batch that has its key, and the rules are asked of that one. Only the senders speak yet.
import type { RuleKind } from '../../../../shared/rule.ts';
import type { StepKey } from '../../../../shared/workflow.ts';
import type { Placed } from '../../emails/computations/threads.ts';
import { lineSpeaking } from './senders.ts';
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
    const line = lineSpeaking(lines, mailbox, emails[i]!.fromAddr);
    starting.set(key, line ? { key, status: line.gives.status, rule: 'senders' } : { key });
  });
  return [...starting.values()];
}
