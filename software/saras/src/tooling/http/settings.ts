// Routes: a member's own settings and their organisation's. The operations are in
// domain/settings: each field sent is one of them, applied in the order written here; a field
// that is refused stops there, and those before it stay applied.
import { profileOf } from '../../domain/observations/profile.ts';
import { run } from '../../domain/operation.ts';
import { chooseLanguage } from '../../domain/settings/choose-language.ts';
import { chooseWriting } from '../../domain/settings/choose-writing.ts';
import { renameOrganization } from '../../domain/settings/rename-organization.ts';
import { setAsideAutomatedFirst } from '../../domain/settings/set-aside-automated-first.ts';
import { setOrganizationKey } from '../../domain/settings/set-organization-key.ts';
import { setOrganizationModel } from '../../domain/settings/set-organization-model.ts';
import { setOwnName } from '../../domain/settings/set-own-name.ts';
import { setSignature } from '../../domain/settings/set-signature.ts';
import { organizationsOf } from '../../domain/state/members.ts';
import { actorOf, done } from './route.ts';
import type { Handle, Route } from './route.ts';

const profile: Handle = async ({ world }, req, res) => void res.json(profileOf(world, actorOf(req), await organizationsOf(world.db, req.user.id)));

const ownSettings: Handle = async ({ world }, req, res) => {
  const { signature, language, name } = req.body;
  const actor = actorOf(req);
  if (typeof name === 'string') await run(world, setOwnName, actor, name);
  if (typeof language === 'string') await run(world, chooseLanguage, actor, language);
  if (typeof signature === 'string') await run(world, setSignature, actor, signature);
  done(res);
};

const organizationSettings: Handle = async ({ world }, req, res) => {
  const { name, writing, skipAutomated, model, openrouterKey } = req.body;
  const actor = actorOf(req);
  if (typeof name === 'string') await run(world, renameOrganization, actor, name);
  if (writing !== undefined) await run(world, chooseWriting, actor, writing);
  if (typeof skipAutomated === 'boolean') await run(world, setAsideAutomatedFirst, actor, skipAutomated);
  if (typeof model === 'string') await run(world, setOrganizationModel, actor, model);
  if (typeof openrouterKey === 'string') await run(world, setOrganizationKey, actor, openrouterKey);
  done(res);
};

export const SETTINGS: Route[] = [
  { method: 'get', path: '/me', handle: profile },
  { method: 'put', path: '/settings', handle: ownSettings },
  { method: 'put', path: '/organization', handle: organizationSettings, for: 'administrators' },
];
