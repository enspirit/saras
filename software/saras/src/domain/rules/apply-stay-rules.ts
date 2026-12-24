// ApplyStayRules — on the server's clock, the software answers the threads that have stood in a step for the days a line on a
// stay says (decision 0099): each is given what the most precise line it meets says, wherever a member had put it, and never a
// value a member gave. One server at a time. A line reads a thread once while it stands there: a thread it does not speak of then
// is not asked again, unless the line is written anew. A thread it moves has moved: its mailbox is told what its new step wants
// (ApplyMailboxRules, decision 0100).
import { log } from '../../tooling/log.ts';
import type { Sql } from '../../tooling/db.ts';
import { giveOnStay } from '../emails/state/standing.ts';
import { staySeen, staying } from '../emails/state/staying.ts';
import type { Stayed } from '../emails/state/staying.ts';
import { operation } from '../operation.ts';
import { givenByLine, heldOnceGiven, plainValues } from './computations/given.ts';
import { SORTING } from './computations/rules.ts';
import type { Line } from './computations/sorting-lines.ts';
import { lineOnStay } from './computations/stay-lines.ts';
import { linesOn } from './state/sorting-lines.ts';

/** How many threads are answered in one look of the clock: the next look takes the rest. */
const AT_ONCE = 200;

/** What a thread holds once the lines due gave it what they say; nothing, when they change nothing of it. */
function givenTo(lines: Line[], stayed: Stayed) {
  const line = lineOnStay(lines.filter((line) => stayed.due.includes(line.id)), stayed.mailbox, { ...stayed, values: plainValues(stayed.values) });
  const next = line && heldOnceGiven(stayed, line.gives, SORTING.kind);
  return next ? [{ id: stayed.thread, was: stayed, next, lines: givenByLine(stayed, next, line.id) }] : [];
}

/** The threads that stayed: noted as read, then given what the lines of their mailbox say. Those given. */
async function answer(tx: Sql): Promise<number[]> {
  const threads = await staying(tx, AT_ONCE);
  if (!threads.length) return [];
  const lines = new Map<number, Line[]>();
  for (const mailbox of new Set(threads.map((stayed) => stayed.mailbox))) lines.set(mailbox, await linesOn(tx, mailbox, 'stay'));
  await staySeen(tx, threads.map((stayed) => stayed.thread), threads[0]!.seen);
  return giveOnStay(tx, threads.flatMap((stayed) => givenTo(lines.get(stayed.mailbox)!, stayed)));
}

export const applyStayRules = operation({
  name: 'ApplyStayRules',
  transactionPolicy: 'within_call',
  call: async (world): Promise<void> => {
    const release = await world.db.holdIfFree('saras.apply-stay-rules');
    if (!release) return;
    try {
      const given = await world.db.transaction(answer);
      if (given.length) log.info('stay-rules.done', { given: given.length });
    } finally {
      await release();
    }
  },
});
