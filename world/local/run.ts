// The operations suite on the stack without containers: `emb run test:operations:local`, or
// `node world/local/run.ts`. The stack is started, the suite is run on it, and it is stopped.
//
//   node world/local/run.ts            the suite; O, METHOD, CASE, ROBUST, FAILFAST, FAST and
//                                      LOG_LEVEL narrow it as they do `emb run test:operations`,
//                                      and what follows is given to opspicy as it is
//   node world/local/run.ts up         the stack alone, until Ctrl-C
//   node world/local/run.ts explorer   the explorer of the suite and its last run, as one page to
//                                      open: no stack is started
//
// opspicy is the version .env.commons names, from npm where the other stacks take its image;
// OPSPICY_BIN names another one, a checkout say.
import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { parseEnv } from 'node:util';
import { DATABASE } from './postgres.ts';
import { addresses, down, report, root, up } from './stack.ts';

const said = (file: string): Record<string, string | undefined> => parseEnv(readFileSync(root + file, 'utf8'));

/** Run beside this process, never in place of it: the seeds a case starts from are installed by this one. */
function opspicy(...args: string[]): Promise<number> {
  const version = said('.env.commons').OPSPICY_IMAGE?.split(':').pop();
  const [command, ...first] = process.env.OPSPICY_BIN ? [process.env.OPSPICY_BIN] : ['npx', '--yes', `@enspirit/opspicy@${version}`];
  // Every case installs a seed, which empties the database: this one is the suites' own, made anew by the stack.
  const env = { ...process.env, ...said('tests/operations/env/base.env'), ...addresses, OPERATIONS_MAY_EMPTY_THE_DATABASE: 'yes' };
  const child = spawn(command ?? 'npx', [...first, ...args], { cwd: `${root}tests/operations`, env, stdio: 'inherit' });
  return new Promise((resolve) => child.on('close', (status) => resolve(status ?? 1)).on('error', () => resolve(1)));
}

const lastRun = `--report=${report}/last.json`;
const explorer = (): Promise<number> => opspicy('explorer', '.', lastRun, `--out=${report}/explorer.html`, '--name=saras', '--runner=emb run test:operations:local');

/** The stack stays up, and says where it is, until it is interrupted. */
const untilInterrupted = (): Promise<number> => {
  const { DATABASE_URL: _, ...apis } = addresses;
  console.log(Object.entries(apis).map(([name, address]) => `${name}=${address}`).join('\n'));
  console.log(`The stack is up on the database ${DATABASE}, its logs in ${report}. Ctrl-C stops it.`);
  return new Promise(() => {});
};

const [first] = process.argv.slice(2);
if (first === 'explorer') process.exit(await explorer());
// Interrupted or stopped, it leaves no process behind.
for (const signal of ['SIGINT', 'SIGTERM'] as const) process.on(signal, () => void down().finally(() => process.exit(130)));
let status = 1;
try {
  await up();
  status = first === 'up' ? await untilInterrupted() : await opspicy('.', lastRun, ...process.argv.slice(2));
} catch (error) {
  console.error((error as Error).message);
} finally {
  await down();
}
process.exit(status);
