// Routes: the threads of the boxes, and the emails exchanged in one thread. The operations are in
// domain/emails.
import type { DateTime } from 'luxon';
import type { WhoseTurn } from '../../../shared/board.ts';
import { listThreads } from '../../domain/emails/list-threads.ts';
import { readThread } from '../../domain/emails/read-thread.ts';
import { run } from '../../domain/operation.ts';
import { actorOf } from './route.ts';
import type { Handle, Route } from './route.ts';

type Asked = WhoseTurn & { box?: string; search?: string; changedSince?: DateTime };

const boxOfThreads: Handle<Asked> = async ({ world }, req, res, { box, search, changedSince, ...turn }) =>
  void res.json(await run(world, listThreads, actorOf(req), box, search, turn, changedSince?.toJSDate()));

const thread: Handle = async ({ world }, req, res) => void res.json(await run(world, readThread, actorOf(req), req.params.id));

export const THREADS: Route[] = [
  { operation: 'ListThreads', handle: boxOfThreads, needs: 'read' },
  { method: 'get', path: '/threads/:id', handle: thread, needs: 'read' },
];
