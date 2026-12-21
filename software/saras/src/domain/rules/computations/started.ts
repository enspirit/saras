// Pure: what the rules of an organisation give the threads a batch of emails starts (decision 0071). The event is `started`: a
// thread starts with the first email of the batch that has its key, and the rules are asked of that one, in their order; the first
// that gives a thread something gives it. It is to sort and has no value yet, so it takes all a rule gives.
import { isMachine } from '../../../../shared/machine.ts';
import { isNewsletter } from '../../../../shared/rule.ts';
import type { MachineHeaders } from '../../../../shared/machine.ts';
import type { Gives, ListHeaders, RuleKind } from '../../../../shared/rule.ts';
import type { Placed, Starting } from '../../emails/computations/threads.ts';
import { FIRST_STEP } from '../../../../shared/workflow.ts';
import { STARTING, heldOnceGiven } from './given.ts';
import type { Asked } from './rules.ts';

/** What one rule says of a thread that starts: what it gives, and its kind; nothing, when it says nothing. */
export type AskedAtStart = (thread: Asked) => { gives: Gives; rule: RuleKind } | undefined;

/** How a thread starts that a rule gave something: where it stands, which rule put it there when one did, its values. */
function startingWith(key: string, said: { gives: Gives; rule: RuleKind } | undefined): Starting {
  const held = said && heldOnceGiven(STARTING, said.gives, said.rule);
  if (!held) return { key };
  return { key, ...(held.statusRule ? { status: held.status, rule: held.statusRule } : {}), ...(Object.keys(held.values).length ? { values: held.values } : {}) };
}

/**
 * The threads a batch starts, each once, in the order of the batch: what the rules say of the email that starts each. A thread starts
 * in the source of the workflow, and a batch that starts threads is of emails received: none is us (sides.ts: a received copy is us
 * once what it copies is kept, and then it joins that thread), and no reply is written yet. Its first email may answer an
 * email saras does not hold.
 */
export function startingBy(emails: { fromAddr: string; subject: string; inReplyTo: string; headers?: ListHeaders & MachineHeaders }[], placed: Placed[], mailbox: number, rules: AskedAtStart[]): Starting[] {
  const starting = new Map<string, Starting>();
  placed.forEach(({ key }, i) => {
    if (key === undefined || starting.has(key)) return;
    const { fromAddr, subject, inReplyTo, headers } = emails[i]!;
    const thread: Asked = { mailbox, status: FIRST_STEP, fromAddr, subject, newsletter: isNewsletter(headers ?? {}), machine: isMachine(headers ?? {}, fromAddr), us: false, answers: inReplyTo !== '', written: false };
    starting.set(key, startingWith(key, rules.map((asked) => asked(thread)).find(Boolean)));
  });
  return [...starting.values()];
}
