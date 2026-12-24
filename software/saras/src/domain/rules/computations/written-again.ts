// Pure: the lines on someone writing again (decision 0126). Of each thread the emails of a batch join, saras having sent none of
// them, the newest is asked, whoever wrote it, we included from another mail client: the most precise line it meets, of who wrote
// it, its subject, who it was sent to, whether it is a newsletter and a step the thread stands in, gives the thread what it says, wherever a member had
// put it, and the thread says a rule put it there.
import { isMachine } from '../../../../shared/machine.ts';
import { isNewsletter } from '../../../../shared/rule.ts';
import type { Joining } from '../../emails/computations/threads.ts';
import { accept, refuse } from '../../refusal.ts';
import type { Verdict } from '../../refusal.ts';
import { givenByLine, heldOnceGiven } from './given.ts';
import type { Held, LinesByKey } from './given.ts';
import { stepsNamed } from './mailbox-lines.ts';
import { SORTING } from './rules.ts';
import { lineSpeaking } from './sorting-lines.ts';
import type { Answered, LinesByDomain } from './sorting-lines.ts';

/** A line on someone writing again: the steps the thread stands in, one at least, and no delay. */
export function mayWrite(given: { standingIn?: unknown; afterDays?: unknown; afterHours?: unknown }): Verdict<Answered> {
  if (given.afterDays !== undefined || given.afterHours !== undefined) return refuse('invalid', given.afterHours === undefined ? 'rules.invalidDays' : 'rules.invalidHours');
  const steps = stepsNamed(given.standingIn);
  return steps.ok ? accept({ on: 'write', standingIn: steps.value, afterDays: null, afterHours: null, effect: null }) : steps;
}

/** A thread an email joins, as it stands: what it holds, read before the lines are asked. */
export type Joined = Held & { id: number };

/** Of the emails of a batch, oldest first, the newest of each thread. */
export const newestByThread = (emails: Joining[]): Joining[] => [...new Map(emails.map((email) => [email.thread, email])).values()];

/** What each thread holds once the lines on someone writing again gave it what they say: those they change, with what they held. */
export function givenOnWrite(mailbox: number, emails: Joining[], threads: Joined[], lines: LinesByDomain): { id: number; was: Held; next: Held; lines: LinesByKey }[] {
  const held = new Map(threads.map((thread) => [thread.id, thread]));
  return newestByThread(emails).flatMap(({ thread, fromAddr, subject, recipients, headers }) => {
    const was = held.get(thread);
    const line = was && lineSpeaking(lines, mailbox, { fromAddr, subject, recipients, newsletter: isNewsletter(headers ?? {}), machine: isMachine(headers ?? {}, fromAddr), status: was.status }, ['write']);
    const next = was && line && heldOnceGiven(was, line.gives, SORTING.kind);
    return was && next ? [{ id: thread, was, next, lines: givenByLine(was, next, line?.id) }] : [];
  });
}
