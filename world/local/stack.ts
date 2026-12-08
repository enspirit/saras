// The stack under the suites, as processes of this machine: what docker-compose.base.yml and
// docker-compose.test.yml make of containers, for who has Node.js and a PostgreSQL server.
//
// The server and the two stand-ins of the world it calls are processes of their own, each given
// only what is written here: nothing of the shell that starts them, nor of `.env`, reaches them.
// The seeds and the mail sink are served by the process that starts the stack.
import { spawn, spawnSync } from 'node:child_process';
import type { ChildProcess } from 'node:child_process';
import { existsSync, mkdirSync, openSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { mailSink } from './mail-sink.ts';
import { connected, DATABASE, databaseMadeAnew, urlOf } from './postgres.ts';
import { seeds } from './seeds.ts';

export const root = fileURLToPath(new URL('../../', import.meta.url));
export const report = `${root}tests/operations/.report`;

/** 73, then the two digits the usual port starts with: beside the development stack, which takes 72 (decision 0018). */
const PORT = { saras: 7330, seeds: 7392, llm: 7380, mail: 7325, mailboxPutBack: 7311 };
const here = (port: number): string => `http://127.0.0.1:${port}`;

/** Where the suite finds the stack: what tests/operations/env/base.env says of the one of containers. */
export const addresses = { SARAS_API: here(PORT.saras), STORAGE_API: here(PORT.seeds), MAILBOX_API: here(PORT.mailboxPutBack), DATABASE_URL: urlOf(DATABASE) };

/** The env files of the stack under the suites, in its order, then what only this stack can say: where things are. */
const SARAS = {
  folder: 'software/saras',
  args: ['--env-file=env/base.env', '--env-file=../../.env.commons', '--env-file=env/devel.env', '--env-file=env/test.env', 'src/main.ts'],
  env: { DATABASE_URL: addresses.DATABASE_URL, PORT: `${PORT.saras}`, OPENROUTER_BASE_URL: `${here(PORT.llm)}/api/v1`, SMTP_URL: `smtp://127.0.0.1:${PORT.mail}?ignoreTLS=true` },
};
const MAILBOX = { folder: 'world/mailbox', args: ['server.ts'], env: { MAILBOX_PUT_BACK_PORT: `${PORT.mailboxPutBack}` } };
const LLM = { folder: 'world/llm', args: ['server.ts'], env: { LLM_PORT: `${PORT.llm}`, LLM_HOST: '127.0.0.1' } };
/** Where the env files of the stack say it is, as the mailbox: on this machine in every stack. */
const MAILHOST = { folder: 'world/mailhost', args: ['server.ts'], env: {}, at: 'http://127.0.0.1:1190' };

const running: ChildProcess[] = [];
const closing: (() => unknown)[] = [];

function started(name: string, { folder, args, env }: { folder: string; args: string[]; env: Record<string, string> }): ChildProcess {
  const log = openSync(`${report}/${name}.log`, 'w');
  const child = spawn(process.execPath, args, { cwd: root + folder, env: { PATH: process.env.PATH, HOME: process.env.HOME, ...env }, stdio: ['ignore', log, log] });
  running.push(child);
  return child;
}

/** Waits for an answer, whatever it is, and not for a process that has stopped. */
async function answers(name: string, url: string, child: ChildProcess): Promise<void> {
  for (let tries = 0; tries < 300; tries++) {
    if (child.exitCode !== null) break;
    if (await fetch(url).then(() => true, () => false)) return;
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  throw new Error(`${name} did not start:\n${readFileSync(`${report}/${name}.log`, 'utf8').split('\n').slice(-15).join('\n')}`);
}

/** What a checkout lacks to run, installed and built as `emb run setup` and `emb run build` do. */
function prepared(): void {
  const npm = (folder: string, ...args: string[]): void => {
    console.log(`${folder}: npm ${args.join(' ')}`);
    if (spawnSync('npm', args, { cwd: root + folder, stdio: 'inherit' }).status !== 0) throw new Error(`npm ${args.join(' ')} failed in ${folder}`);
  };
  for (const folder of [SARAS.folder, MAILBOX.folder]) if (!existsSync(`${root}${folder}/node_modules`)) npm(folder, 'ci');
  if (!existsSync(`${root}${SARAS.folder}/public/js`)) npm(SARAS.folder, 'run', 'build');
  mkdirSync(report, { recursive: true });
}

export async function up(): Promise<void> {
  prepared();
  await databaseMadeAnew();
  const database = await connected(DATABASE);
  const storage = seeds(database, `${root}software/storage/data`).listen(PORT.seeds, '127.0.0.1');
  const mail = mailSink().listen(PORT.mail, '127.0.0.1');
  closing.push(() => storage.close(), () => mail.close(), () => database.end());
  await Promise.all([
    answers('llm', `${here(PORT.llm)}/api/v1/requests`, started('llm', LLM)),
    answers('mailbox', addresses.MAILBOX_API, started('mailbox', MAILBOX)),
    answers('mailhost', MAILHOST.at, started('mailhost', MAILHOST)),
  ]);
  await answers('saras', `${addresses.SARAS_API}/api/public`, started('saras', SARAS));
}

export async function down(): Promise<void> {
  for (const child of running) child.kill();
  for (const close of closing) await close();
}
