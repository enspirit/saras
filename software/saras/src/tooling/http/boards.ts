// Routes: the boards of a member, and the threads each shows. The operations are in domain/boards;
// what each is given is checked against the type the specification gives it.
import type { DateTime } from 'luxon';
import type { BoardFilter, BoardGiven } from '../../../shared/board.ts';
import { arrangeBoards } from '../../domain/boards/arrange-boards.ts';
import { createBoard } from '../../domain/boards/create-board.ts';
import { deleteBoard } from '../../domain/boards/delete-board.ts';
import { editBoard } from '../../domain/boards/edit-board.ts';
import { listBoards } from '../../domain/boards/list-boards.ts';
import { readProcess } from '../../domain/boards/read-process.ts';
import { tryBoardFilter } from '../../domain/boards/try-board-filter.ts';
import { run } from '../../domain/operation.ts';
import { actorOf, done } from './route.ts';
import type { Handle, Route } from './route.ts';

type Named = { id: number };

const list: Handle<{ changedSince?: DateTime; sinceVisit?: boolean }> = async ({ world }, req, res, { changedSince, sinceVisit }) =>
  void res.json(await run(world, listBoards, actorOf(req), { changedSince: changedSince?.toJSDate(), sinceVisit }));


const tryIt: Handle<{ filter: BoardFilter }> = async ({ world }, req, res, { filter }) => void res.json(await run(world, tryBoardFilter, actorOf(req), filter));

const process: Handle<{ filter: BoardFilter; changedSince?: DateTime; stepsChangedSince?: DateTime; search?: string }> = async ({ world }, req, res, { filter, changedSince, stepsChangedSince, search }) =>
  void res.json(await run(world, readProcess, actorOf(req), filter, changedSince?.toJSDate(), search, (stepsChangedSince ?? changedSince)?.toJSDate()));

const create: Handle<BoardGiven> = async ({ world }, req, res, board) => void res.status(201).json(await run(world, createBoard, actorOf(req), board));

const edit: Handle<Named & BoardGiven> = async ({ world }, req, res, { id, ...board }) => void res.json(await run(world, editBoard, actorOf(req), id, board));

const arrange: Handle<{ boards: number[] }> = async ({ world }, req, res, { boards }) => {
  await run(world, arrangeBoards, actorOf(req), boards);
  done(res);
};

const remove: Handle<Named> = async ({ world }, req, res, { id }) => {
  await run(world, deleteBoard, actorOf(req), id);
  done(res);
};

// /boards/try, /boards/process and /boards/order before /boards/:id, which would take them.
export const BOARDS: Route[] = [
  { operation: 'ListBoards', handle: list, needs: 'read' },
  { operation: 'CreateBoard', handle: create },
  { operation: 'TryBoardFilter', handle: tryIt },
  { operation: 'ReadProcess', handle: process },
  { operation: 'ArrangeBoards', handle: arrange },
  { operation: 'EditBoard', handle: edit },
  { operation: 'DeleteBoard', handle: remove },
];
