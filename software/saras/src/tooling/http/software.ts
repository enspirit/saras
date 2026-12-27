// The software's own calls: the server's jobs, asked for by the software, which signs in with its
// token alone (decision 0022). They are mounted only when SOFTWARE_TOKEN is set: otherwise nothing
// under /api/software is answered at all.
import { createHash, timingSafeEqual } from 'node:crypto';
import type { RequestHandler } from 'express';
import { deliverNewEmail } from '../../domain/composing/deliver-new-email.ts';
import { fetchMailbox } from '../../domain/mailboxes/fetch-mailbox.ts';
import { run } from '../../domain/operation.ts';
import { deliverReply } from '../../domain/replying/deliver-reply.ts';
import { prepareProposals } from '../../domain/replying/prepare-proposals.ts';
import { Refusal } from '../../domain/refusal.ts';
import { runNow } from '../clock.ts';
import { jobNamed } from '../jobs.ts';
import type { JobName } from '../jobs.ts';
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
const JOBS: { operation: string; job: JobName }[] = [
  { operation: 'ExpireSessions', job: 'expire-sessions' },
  { operation: 'ErasePastRetention', job: 'erase-past-retention' },
  { operation: 'FetchEveryMailbox', job: 'fetch-mailboxes' },
  { operation: 'FetchWhatIsLeft', job: 'fetch-what-is-left' },
  { operation: 'DeliverDueReplies', job: 'deliver-replies' },
  { operation: 'ApplyMailboxRules', job: 'apply-mailbox-rules' },
  { operation: 'ApplyStayRules', job: 'apply-stay-rules' },
  { operation: 'DeliverDueNewEmails', job: 'deliver-new-emails' },
];

/** A job of the clock, run at once. */
const job = ({ operation, job }: { operation: string; job: JobName }): Route => ({
  operation,
  needs: 'software',
  handle: async ({ world }, _req, res) => {
    await runNow(world.db, jobNamed(world, job));
    done(res);
  },
});

/** The proposals of a mailbox, written by the software as its owner: what a fetch does when the organisation writes at fetch, asked for. */
const proposals: Route = {
  operation: 'PrepareProposals',
  needs: 'software',
  handle: async ({ world }, req, res) => void res.json({ error: await run(world, prepareProposals, req.params.id) }),
};

/** FetchMailbox: what the software does of one mailbox that is to be fetched, asked for here as it is of every mailbox on the clock. */
const fetchOne: Route = { operation: 'FetchMailbox', needs: 'software', handle: async ({ world }, req, res) => void res.json(await run(world, fetchMailbox, req.params.id)) };

/** DeliverReply: what the software does of one reply whose time is up, asked for here whatever the time. */
const deliverOne: Route = { operation: 'DeliverReply', needs: 'software', handle: async ({ world }, req, res) => void res.json(await run(world, deliverReply, req.params.id)) };

/** DeliverNewEmail: the same of one new email that is leaving. */
const deliverNew: Route = { operation: 'DeliverNewEmail', needs: 'software', handle: async ({ world }, req, res) => void res.json(await run(world, deliverNewEmail, req.params.id)) };

export const SOFTWARE: Route[] = [...JOBS.map(job), fetchOne, proposals, deliverOne, deliverNew];
