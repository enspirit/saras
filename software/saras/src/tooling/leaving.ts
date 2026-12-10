// A reply that is leaving is handed over by the server that took it, when its time is up: a timer
// of this server, which nothing waits for and which keeps no server alive. What it runs is what
// the clock runs, DeliverDueReplies: it hands over what the database says is due, and nothing
// else, so that a reply taken back meanwhile is not looked for. A server that stops meanwhile
// loses the timer, and loses nothing: the clock of any server hands over what is due (tasks.ts,
// decision 0060).
import { deliverDueReplies } from '../domain/replying/deliver-due-replies.ts';
import { run } from '../domain/operation.ts';
import type { World } from '../domain/world.ts';
import { errorMessage } from './errors.ts';
import { log } from './log.ts';

/** Beyond this, no timer is set: the clock takes it. */
const LONGEST_WAIT_MS = 10 * 60_000;

/** What is added to the wait, for the database to say it is due when the timer says so. */
const MARGIN_MS = 300;

/** Has this server hand over what is due when the reply leaves. */
export function deliverWhenDue(world: World, leavesAt: string): void {
  const wait = new Date(leavesAt).getTime() - Date.now();
  if (wait > LONGEST_WAIT_MS) return;
  const deliver = (): Promise<void> => run(world, deliverDueReplies).catch((e) => log.error('replies not delivered', { error: errorMessage(e) }));
  setTimeout(() => void deliver(), Math.max(0, wait) + MARGIN_MS).unref();
}
