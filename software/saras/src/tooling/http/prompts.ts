// Routes: the prompts of an organisation, shared by its members and maintained by its
// administrators. The operations are in domain/prompts; each checks for itself who asks.
import { listPrompts } from '../../domain/prompts/list-prompts.ts';
import { listReadyMadePrompts } from '../../domain/prompts/list-ready-made-prompts.ts';
import { readCorrections } from '../../domain/prompts/read-corrections.ts';
import { run } from '../../domain/operation.ts';
import { createPrompt } from '../../domain/prompts/create-prompt.ts';
import { deletePrompt } from '../../domain/prompts/delete-prompt.ts';
import { editPrompt } from '../../domain/prompts/edit-prompt.ts';
import { actorOf, done } from './route.ts';
import type { Handle, Route } from './route.ts';

const list: Handle = async ({ world }, req, res) => void res.json(await run(world, listPrompts, actorOf(req)));

const readyMade: Handle = async ({ world }, req, res) => void res.json(await run(world, listReadyMadePrompts, actorOf(req)));

const create: Handle = async ({ world }, req, res) => void res.status(201).json(await run(world, createPrompt, actorOf(req), req.body));

const edit: Handle = async ({ world }, req, res) => {
  await run(world, editPrompt, actorOf(req), req.params.id, req.body);
  done(res);
};

const remove: Handle = async ({ world }, req, res) => {
  await run(world, deletePrompt, actorOf(req), req.params.id);
  done(res);
};

const corrections: Handle = async ({ world }, req, res) => void res.json(await run(world, readCorrections, actorOf(req), req.params.id));

export const PROMPTS: Route[] = [
  { method: 'get', path: '/prompts', handle: list },
  { method: 'get', path: '/prompts/ready-made', handle: readyMade, for: 'administrators' },
  { method: 'post', path: '/prompts', handle: create },
  { method: 'put', path: '/prompts/:id', handle: edit },
  { method: 'delete', path: '/prompts/:id', handle: remove },
  { method: 'get', path: '/prompts/:id/corrections', handle: corrections, for: 'administrators' },
];
