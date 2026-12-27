// Routes: the keys a member gives AI agents, each to one board. The operations are in domain/delegating; what an agent
// does with one is asked for on routes of its own (agents.ts).
import type { BoardKeyGiven } from '../../../shared/board-key.ts';
import { confirmBoardKey } from '../../domain/delegating/confirm-board-key.ts';
import { createBoardKey } from '../../domain/delegating/create-board-key.ts';
import { listBoardKeys } from '../../domain/delegating/list-board-keys.ts';
import { revokeBoardKey } from '../../domain/delegating/revoke-board-key.ts';
import { run } from '../../domain/operation.ts';
import { actorOf, done } from './route.ts';
import type { Handle, Route } from './route.ts';

const list: Handle = async ({ world }, req, res) => void res.json(await run(world, listBoardKeys, actorOf(req)));

const create: Handle<BoardKeyGiven> = async ({ world }, req, res, given) => void res.status(201).json(await run(world, createBoardKey, actorOf(req), given));

const confirm: Handle<{ id: number }> = async ({ world }, req, res, { id }) => void res.json(await run(world, confirmBoardKey, actorOf(req), id));

const revoke: Handle<{ id: number }> = async ({ world }, req, res, { id }) => {
  await run(world, revokeBoardKey, actorOf(req), id);
  done(res);
};

export const BOARD_KEYS: Route[] = [
  { operation: 'ListBoardKeys', handle: list },
  { operation: 'CreateBoardKey', handle: create },
  { operation: 'ConfirmBoardKey', handle: confirm },
  { operation: 'RevokeBoardKey', handle: revoke },
];
