// Routes: the attributes an organisation gives its emails. The operations are in domain/attributes,
// and in domain/sorting those that give an email a value.
import { createAttribute } from '../../domain/attributes/create-attribute.ts';
import { deleteAttribute } from '../../domain/attributes/delete-attribute.ts';
import { editAttribute } from '../../domain/attributes/edit-attribute.ts';
import { run } from '../../domain/operation.ts';
import { setEmailAttribute } from '../../domain/sorting/set-email-attribute.ts';
import { setAttributeOfSelection } from '../../domain/sorting/set-attribute-of-selection.ts';
import { checkRule } from '../../domain/attributes/check-rule.ts';
import { listAttributes } from '../../domain/attributes/list-attributes.ts';
import { readRuleWritingSkill } from '../../domain/attributes/read-rule-writing-skill.ts';
import { tryRule } from '../../domain/attributes/try-rule.ts';
import { SKILL_NAME } from '../../domain/attributes/computations/rule-writing-skill.ts';
import { sortAgainByRule } from '../../domain/sorting/sort-again-by-rule.ts';
import { zip } from '../zip.ts';
import { actorOf, done } from './route.ts';
import type { Handle, Route } from './route.ts';

const list: Handle = async ({ world }, req, res) => void res.json(await run(world, listAttributes, actorOf(req)));

const create: Handle = async ({ world }, req, res) => void res.status(201).json(await run(world, createAttribute, actorOf(req), req.body));

const edit: Handle = async ({ world }, req, res) => void res.json(await run(world, editAttribute, actorOf(req), req.params.key, req.body));

const remove: Handle = async ({ world }, req, res) => {
  await run(world, deleteAttribute, actorOf(req), req.params.key);
  done(res);
};

const tryIt: Handle = async ({ world }, req, res) => void res.json(await run(world, tryRule, actorOf(req), req.body));

const check: Handle = async ({ world }, req, res) => void res.json(await run(world, checkRule, req.body));

const sortAgain: Handle = async ({ world }, req, res) => void res.json(await run(world, sortAgainByRule, actorOf(req), req.params.key));

/** The skill an AI agent is handed to write a rule: a folder with its one file, as an archive to download. For one attribute, it names it and its values. */
const skill: Handle = async ({ world }, req, res) => {
  const archive = zip([{ path: `${SKILL_NAME}/SKILL.md`, content: await run(world, readRuleWritingSkill, actorOf(req), req.params.key) }]);
  res.set({ 'content-type': 'application/zip', 'content-disposition': `attachment; filename="${SKILL_NAME}.zip"` }).send(archive);
};

const setOnSelection: Handle = async ({ world }, req, res) =>
  void res.json(await run(world, setAttributeOfSelection, actorOf(req), req.body.selection, req.params.key, req.body.value));

const setOnEmail: Handle = async ({ world }, req, res) => {
  await run(world, setEmailAttribute, actorOf(req), req.params.id, req.params.key, req.body.value);
  done(res);
};

export const ATTRIBUTES: Route[] = [
  { method: 'get', path: '/attributes', handle: list },
  { method: 'post', path: '/attributes', handle: create },
  { method: 'post', path: '/attributes/try', handle: tryIt, for: 'administrators' },
  { method: 'post', path: '/attributes/check', handle: check, for: 'administrators' },
  { method: 'get', path: '/attributes/skill', handle: skill, for: 'administrators' },
  { method: 'get', path: '/attributes/:key/skill', handle: skill, for: 'administrators' },
  { method: 'put', path: '/attributes/:key', handle: edit },
  { method: 'delete', path: '/attributes/:key', handle: remove },
  { method: 'post', path: '/attributes/:key/sort-again', handle: sortAgain },
  { method: 'post', path: '/emails/selection/attributes/:key', handle: setOnSelection },
  { method: 'put', path: '/emails/:id/attributes/:key', handle: setOnEmail },
];
