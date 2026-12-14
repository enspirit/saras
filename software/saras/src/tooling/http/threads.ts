// Routes: the threads of the boxes, and the emails exchanged in one thread. The operations are in
// domain/emails.
import type { LastWord } from '../../../shared/board.ts';
import { listThreads } from '../../domain/emails/list-threads.ts';
import { readThread } from '../../domain/emails/read-thread.ts';
import { run } from '../../domain/operation.ts';
import { actorOf } from './route.ts';
import type { Handle, Route } from './route.ts';

type Asked = { box?: string; search?: string; lastWord?: LastWord };

const boxOfThreads: Handle<Asked> = async ({ world }, req, res, { box, search, lastWord }) => void res.json(await run(world, listThreads, actorOf(req), box, search, lastWord));

const thread: Handle = async ({ world }, req, res) => void res.json(await run(world, readThread, actorOf(req), req.params.id));

export const THREADS: Route[] = [
  { operation: 'ListThreads', handle: boxOfThreads },
  { method: 'get', path: '/threads/:id', handle: thread },
];
