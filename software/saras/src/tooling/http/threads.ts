// Routes: the threads of the boxes, and the emails exchanged in one thread. The operations are in
// domain/emails.
import { listThreads } from '../../domain/emails/list-threads.ts';
import { readThread } from '../../domain/emails/read-thread.ts';
import { run } from '../../domain/operation.ts';
import { actorOf } from './route.ts';
import type { Handle, Route } from './route.ts';

const boxOfThreads: Handle = async ({ world }, req, res) => void res.json(await run(world, listThreads, actorOf(req), req.query.box, req.query.search));

const thread: Handle = async ({ world }, req, res) => void res.json(await run(world, readThread, actorOf(req), req.params.id));

export const THREADS: Route[] = [
  { method: 'get', path: '/threads', handle: boxOfThreads },
  { method: 'get', path: '/threads/:id', handle: thread },
];
