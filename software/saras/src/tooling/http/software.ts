// The software's own calls: the server's jobs, asked for by the software, which signs in with its
// token alone (decision 0022). They are mounted only when SOFTWARE_TOKEN is set: otherwise nothing
// under /api/software is answered at all.
import { createHash, timingSafeEqual } from 'node:crypto';
import type { RequestHandler } from 'express';
import { fetchMailboxAsked } from '../../domain/mailboxes/fetch-mailbox.ts';
import { Refusal } from '../../domain/refusal.ts';
import { runNow } from '../clock.ts';
import { taskNamed } from '../tasks.ts';
import type { TaskName } from '../tasks.ts';
import { done } from './route.ts';
import type { Route } from './route.ts';

const digest = (text: string): Buffer => createHash('sha256').update(text).digest();

/** Lets the software through when it signs in with the token: compared as digests, in constant time, and never told. */
export const softwareOnly = (token: string): RequestHandler => (req, _res, next) => {
  const sent = /^Bearer (.+)$/.exec(String(req.headers.authorization ?? ''))?.[1] ?? '';
  const same = timingSafeEqual(digest(sent), digest(token));
  next(same ? undefined : new Refusal('unauthenticated', 'auth.softwareOnly'));
};

/** Each job the software may ask for, by the operation of the specification that asks for it. */
const JOBS: { operation: string; task: TaskName }[] = [
  { operation: 'ExpireSessions', task: 'expire-sessions' },
  { operation: 'ErasePastRetention', task: 'erase-past-retention' },
  { operation: 'FetchEveryMailbox', task: 'fetch-mailboxes' },
];

/** FetchMailbox: what the software does of one mailbox that is to be fetched, asked for here as it is of every mailbox on the clock. */
const FETCH_MAILBOX: Route = { operation: 'FetchMailbox', for: 'software', handle: async ({ world }, req, res) => void res.json(await fetchMailboxAsked(world, req.params.id)) };

export const SOFTWARE: Route[] = [
  ...JOBS.map(({ operation, task }): Route => ({
    operation,
    for: 'software',
    // A job that fails is refused to the software as the error of the server: the same answer as any other failure.
    handle: async ({ world }, _req, res) => {
      await runNow(world.db, taskNamed(world, task));
      done(res);
    },
  })),
  FETCH_MAILBOX,
];
