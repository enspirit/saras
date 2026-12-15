// What a move asks of a mailbox (decision 0091), by the kinds of the two steps and the switches of the mailbox, never by a step's
// name: what leaves the source is marked read; what reaches a done or a sink step from another kind is archived; what comes back
// from one to the source or an active step is put back in the folder watched.
import type { Switches } from '../../mailboxes/computations/mirror-switches.ts';
import { STEPS } from '../../../../shared/workflow.ts';
import type { StepKind } from '../../../../shared/workflow.ts';

/** What a move asks of the mailbox: each of the three, or none. */
export type Asked = Switches;

const kindOf = (step: string): StepKind | undefined => STEPS.find((s) => s.key === step)?.kind;

/** A step that puts a thread out of the inbox: it ended, or was put away. */
const putAway = (kind: StepKind | undefined): boolean => kind === 'done' || kind === 'sink';

/** What moving a thread from one step to another asks of its mailbox, as far as its switches let it; nothing of a step it does not know. */
export function askedOf(from: string, to: string, switches: Switches): Asked {
  const [was, is] = [kindOf(from), kindOf(to)];
  if (!was || !is) return { read: false, archive: false, back: false };
  return {
    read: switches.read && was === 'source' && is !== 'source',
    archive: switches.archive && !putAway(was) && putAway(is),
    back: switches.back && putAway(was) && !putAway(is),
  };
}

/** Whether a move asks nothing of the mailbox. */
export const asksNothing = ({ read, archive, back }: Asked): boolean => !read && !archive && !back;
