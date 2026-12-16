// ApplyStayRules — on the server's clock, the software answers the threads that have stood in a step for the days a line says
// (decision 0099): the sorting rule gives each what the most precise line it meets says, wherever a member had put it, and the
// mailbox rules ask its mailbox what the lines it meets ask, of all its emails. One server at a time; one connection to a mailbox
// for all it is asked at a look; no transaction held while a mailbox is asked. A line reads a thread once while it stands there: a
// thread it does not speak of then is not asked again, unless the line is written anew. A mailbox that fails is logged by numbers
// and its threads asked again a while after; what the sorting rule gives the others is given all the same.
import { log } from '../../tooling/log.ts';
import type { Sql } from '../../tooling/db.ts';
import { relocate } from '../emails/state/owed.ts';
import { giveOnStay } from '../emails/state/standing.ts';
import { staySeen, staying } from '../emails/state/staying.ts';
import type { Stayed } from '../emails/state/staying.ts';
import { mailboxById } from '../mailboxes/state/mailboxes.ts';
import type { AccountRow, MailboxChange } from '../model/mailbox.ts';
import { operation } from '../operation.ts';
import type { Untransacted } from '../world.ts';
import { asked, changeOf } from './apply-mailbox-rules.ts';
import { heldOnceGiven, plainValues } from './computations/given.ts';
import type { Held } from './computations/given.ts';
import { SORTING } from './computations/rules.ts';
import type { Line } from './computations/sorting-lines.ts';
import { saidOfStay } from './computations/stay-lines.ts';
import { linesOn } from './state/sorting-lines.ts';

/** How many threads are answered in one look of the clock: the next look takes the rest. */
const AT_ONCE = 50;

/** What the lines due say of one thread: what it holds from now on, if they give it something, and what they ask of its mailbox. */
interface Said {
  stayed: Stayed;
  next: Held | undefined;
  change: MailboxChange | null;
}

async function saidOf(tx: Sql, mailbox: AccountRow, lines: Line[], stayed: Stayed): Promise<Said> {
  const due = lines.filter((line) => stayed.due.includes(line.id));
  const { gives, asks } = saidOfStay(due, mailbox.id, { ...stayed, values: plainValues(stayed.values) });
  const change = await changeOf(tx, mailbox, asks, { thread: stayed.thread, since: stayed.seen });
  return { stayed, next: gives && heldOnceGiven(stayed, gives, SORTING.kind), change };
}

/** The mailbox, and what is said of each of its threads that stayed. */
const saying = (world: Untransacted, mailboxId: number, threads: Stayed[]) =>
  world.db.transaction(async (tx) => {
    const [mailbox, lines] = [await mailboxById(tx, mailboxId), await linesOn(tx, mailboxId, 'stay')];
    const said: Said[] = [];
    for (const stayed of threads) said.push(await saidOf(tx, mailbox, lines, stayed));
    return { mailbox, said };
  });

/** The threads of one mailbox: it is asked, then they are noted as read and given what the rule gives; those a mailbox failed to answer wait. */
async function answerMailbox(world: Untransacted, mailboxId: number, threads: Stayed[]): Promise<void> {
  const { mailbox, said } = await saying(world, mailboxId, threads);
  const asking = said.filter(({ change }) => change);
  const relocated = await asked(world, mailbox, asking.map(({ change }) => change!), asking.map(({ stayed }) => stayed.thread));
  const done = relocated ? said : said.filter(({ change }) => !change);
  const given = await world.db.transaction(async (tx) => {
    await relocate(tx, mailbox.id, relocated ?? []);
    await staySeen(tx, done.map(({ stayed }) => stayed.thread), threads[0]!.seen);
    return giveOnStay(tx, done.flatMap(({ stayed, next }) => (next ? [{ id: stayed.thread, was: stayed, next }] : [])));
  });
  log.info('stay-rules.done', { mailbox: mailbox.id, threads: done.length, given: given.length });
}

/** The threads that stayed, each mailbox in turn. */
async function answerEach(world: Untransacted): Promise<void> {
  const threads = await world.db.transaction((tx) => staying(tx, AT_ONCE));
  const byMailbox = new Map<number, Stayed[]>();
  for (const stayed of threads) byMailbox.set(stayed.mailbox, [...(byMailbox.get(stayed.mailbox) ?? []), stayed]);
  for (const [mailbox, stayed] of byMailbox) await answerMailbox(world, mailbox, stayed);
}

export const applyStayRules = operation({
  name: 'ApplyStayRules',
  transactionPolicy: 'within_call',
  call: async (world): Promise<void> => {
    const release = await world.db.holdIfFree('saras.apply-stay-rules');
    if (!release) return;
    try {
      await answerEach(world);
    } finally {
      await release();
    }
  },
});
