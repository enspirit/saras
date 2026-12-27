// Routes: the attributes an organisation gives its emails. The operations are in domain/attributes,
// and in domain/sorting those that give an email a value.
import { createAttribute } from '../../domain/attributes/create-attribute.ts';
import { deleteAttribute } from '../../domain/attributes/delete-attribute.ts';
import { editAttribute } from '../../domain/attributes/edit-attribute.ts';
import { run } from '../../domain/operation.ts';
import { setEmailAttribute } from '../../domain/sorting/set-email-attribute.ts';
import { setAttributeOfSelection } from '../../domain/sorting/set-attribute-of-selection.ts';
import { listAttributes } from '../../domain/attributes/list-attributes.ts';
import { actorOf, done } from './route.ts';
import type { Handle, Route } from './route.ts';

const list: Handle = async ({ world }, req, res) => void res.json(await run(world, listAttributes, actorOf(req)));

const create: Handle = async ({ world }, req, res) => void res.status(201).json(await run(world, createAttribute, actorOf(req), req.body));

const edit: Handle = async ({ world }, req, res) => void res.json(await run(world, editAttribute, actorOf(req), req.params.key, req.body));

const remove: Handle = async ({ world }, req, res) => {
  await run(world, deleteAttribute, actorOf(req), req.params.key);
  done(res);
};

const setOnSelection: Handle = async ({ world }, req, res) =>
  void res.json(await run(world, setAttributeOfSelection, actorOf(req), req.body.selection, req.params.key, req.body.value));

const setOnEmail: Handle = async ({ world }, req, res) => {
  await run(world, setEmailAttribute, actorOf(req), req.params.id, req.params.key, req.body.value);
  done(res);
};

export const ATTRIBUTES: Route[] = [
  { method: 'get', path: '/attributes', handle: list, needs: 'read' },
  { method: 'post', path: '/attributes', handle: create },
  { method: 'put', path: '/attributes/:key', handle: edit },
  { method: 'delete', path: '/attributes/:key', handle: remove },
  { method: 'post', path: '/emails/selection/attributes/:key', handle: setOnSelection },
  { method: 'put', path: '/emails/:id/attributes/:key', handle: setOnEmail, needs: 'setValues' },
];
