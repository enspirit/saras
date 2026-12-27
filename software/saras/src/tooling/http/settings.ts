// Routes: a member's own settings and their organisation's. The operations are in
// domain/settings: each field sent is one of them, applied in the order written here; a field
// that is refused stops there, and those before it stay applied.
import { run } from '../../domain/operation.ts';
import { applyFurnishing } from '../../domain/settings/apply-furnishing.ts';
import { choosePuttingBack } from '../../domain/settings/choose-putting-back.ts';
import { allowBoardKeys } from '../../domain/settings/allow-board-keys.ts';
import { chooseLanguage } from '../../domain/settings/choose-language.ts';
import { chooseWorkflow } from '../../domain/settings/choose-workflow.ts';
import { chooseWriting } from '../../domain/settings/choose-writing.ts';
import { renameOrganization } from '../../domain/settings/rename-organization.ts';
import { resetOrganization } from '../../domain/settings/reset-organization.ts';
import { setOrganizationKey } from '../../domain/settings/set-organization-key.ts';
import { setOrganizationModel } from '../../domain/settings/set-organization-model.ts';
import { setOwnName } from '../../domain/settings/set-own-name.ts';
import { readProfile } from '../../domain/settings/read-profile.ts';
import { setSignature } from '../../domain/settings/set-signature.ts';
import { actorOf, done, originOf } from './route.ts';
import type { Handle, Route } from './route.ts';

const profile: Handle = async ({ world }, req, res) => void res.json(await run(world, readProfile, actorOf(req)));

const ownSettings: Handle = async ({ world }, req, res) => {
  const { signature, language, name } = req.body;
  const actor = actorOf(req);
  if (typeof name === 'string') await run(world, setOwnName, actor, name);
  if (typeof language === 'string') await run(world, chooseLanguage, actor, language);
  if (typeof signature === 'string') await run(world, setSignature, actor, signature);
  done(res);
};

const organizationSettings: Handle = async ({ world }, req, res) => {
  const { name, writing, workflow, putsBack, boardKeys, model, openrouterKey } = req.body;
  const actor = actorOf(req);
  if (typeof name === 'string') await run(world, renameOrganization, actor, name);
  if (writing !== undefined) await run(world, chooseWriting, actor, writing);
  if (workflow !== undefined) await run(world, chooseWorkflow, actor, workflow);
  if (putsBack !== undefined) await run(world, choosePuttingBack, actor, putsBack);
  if (boardKeys !== undefined) await run(world, allowBoardKeys, actor, boardKeys);
  if (typeof model === 'string') await run(world, setOrganizationModel, actor, model);
  if (typeof openrouterKey === 'string') await run(world, setOrganizationKey, actor, openrouterKey);
  done(res);
};

const furnish: Handle = async ({ world }, req, res) => (await run(world, applyFurnishing, actorOf(req), req.body), done(res));
const reset: Handle = async ({ world }, req, res) => (await run(world, resetOrganization, originOf(req), actorOf(req), req.body), done(res));

export const SETTINGS: Route[] = [
  { method: 'get', path: '/me', handle: profile },
  { method: 'put', path: '/settings', handle: ownSettings },
  { method: 'put', path: '/organization', handle: organizationSettings, for: 'administrators' },
  { operation: 'ApplyFurnishing', handle: furnish, for: 'administrators' },
  { operation: 'ResetOrganization', handle: reset },
];
