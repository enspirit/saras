// What the server does on its own: each job with its period. The clock runs them (main.ts), and the
// software's route runs one at once when it is asked to (tooling/http/software.ts): the same jobs,
// so that a test sees what the clock would do.
import { expireSessions } from '../domain/access/expire-sessions.ts';
import { run } from '../domain/operation.ts';
import type { Transactable } from '../domain/operation.ts';
import { erasePastRetention } from '../domain/retention/erase-past-retention.ts';
import type { World } from '../domain/world.ts';
import type { Task } from './clock.ts';

export type TaskName = 'expire-sessions' | 'erase-past-retention' | 'fetch-mailboxes';

/** What the jobs are run in: what an operation run in a transaction needs, and the fetching. */
type Clockwork = Transactable & Pick<World, 'fetching'>;

/** The jobs of the server. A period of 0 means the clock does not run it: it is asked for, by the software, all the same. */
export function tasksOf(world: Clockwork): Task[] {
  return [
    { name: 'expire-sessions', everySeconds: 3_600, run: () => run(world, expireSessions) },
    { name: 'erase-past-retention', everySeconds: 3_600, run: () => run(world, erasePastRetention) },
    { name: 'fetch-mailboxes', everySeconds: world.config.syncIntervalMinutes * 60, run: () => world.fetching.syncAll() },
  ];
}

/** One job of the server, by its name. */
export function taskNamed(world: Clockwork, name: TaskName): Task {
  const found = tasksOf(world).find((task) => task.name === name);
  if (!found) throw new Error(`no task is named ${name}`);
  return found;
}
