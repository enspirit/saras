// What the server does on its own: each job with its period. The clock runs them (main.ts), and the
// software's route runs one at once when it is asked to (tooling/http/software.ts): the same jobs,
// so that a test sees what the clock would do.
import { expireSessions } from '../domain/access/expire-sessions.ts';
import { fetchEveryMailbox } from '../domain/mailboxes/fetch-every-mailbox.ts';
import { fetchWhatIsLeft } from '../domain/mailboxes/fetch-what-is-left.ts';
import { run } from '../domain/operation.ts';
import { deliverDueNewEmails } from '../domain/composing/deliver-due-new-emails.ts';
import { deliverDueReplies } from '../domain/replying/deliver-due-replies.ts';
import { erasePastRetention } from '../domain/emails/erase-past-retention.ts';
import { applyMailboxRules } from '../domain/rules/apply-mailbox-rules.ts';
import { applyStayRules } from '../domain/rules/apply-stay-rules.ts';
import type { World } from '../domain/world.ts';
import type { Job } from './clock.ts';

export type JobName = 'expire-sessions' | 'erase-past-retention' | 'fetch-mailboxes' | 'fetch-what-is-left' | 'deliver-replies' | 'deliver-new-emails' | 'apply-mailbox-rules' | 'apply-stay-rules';

/** The jobs of the server: each an operation, run. A period of 0 means the clock does not run it: it is asked for, by the software, all the same. */
export function jobsOf(world: World): Job[] {
  return [
    { name: 'expire-sessions', everySeconds: 3_600, run: () => run(world, expireSessions) },
    { name: 'erase-past-retention', everySeconds: 3_600, run: () => run(world, erasePastRetention) },
    { name: 'fetch-mailboxes', everySeconds: world.config.syncIntervalMinutes * 60, run: () => run(world, fetchEveryMailbox) },
    // At every look of the clock, where the server fetches on its own: the mailboxes of which something is left to come, and whose host may be asked (decision 0061).
    { name: 'fetch-what-is-left', everySeconds: world.config.syncIntervalMinutes > 0 ? 15 : 0, run: () => run(world, fetchWhatIsLeft) },
    // Due at every look of the clock: what it finds is what a server that stopped left behind, the server that takes a reply handing it over itself.
    { name: 'deliver-replies', everySeconds: 15, run: () => run(world, deliverDueReplies) },
    // The same of the new emails that are leaving (decision 0072).
    { name: 'deliver-new-emails', everySeconds: 15, run: () => run(world, deliverDueNewEmails) },
    // What becomes of the emails of the threads that have something to tell their mailbox, once the time to take a move back has passed (decision 0100).
    { name: 'apply-mailbox-rules', everySeconds: 15, run: () => run(world, applyMailboxRules) },
    // What the lines on a stay say of the threads that have stood where they do for the days they name (decision 0099): days are not counted to the second.
    { name: 'apply-stay-rules', everySeconds: 60, run: () => run(world, applyStayRules) },
  ];
}

/** One job of the server, by its name. */
export function jobNamed(world: World, name: JobName): Job {
  const found = jobsOf(world).find((job) => job.name === name);
  if (!found) throw new Error(`no job is named ${name}`);
  return found;
}
