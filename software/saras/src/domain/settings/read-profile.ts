// ReadProfile — observation: what a signed-in member is told about themselves, the organisation
// their browser acts in, those they are a member of, and this server. Of the organisations they
// do not act in: their name and what the person is there, and nothing else.
import type { Profile } from '../../../shared/member.ts';
import type { Organization } from '../../../shared/organization.ts';
import { PRIVACY } from '../../tooling/llm/openrouter.ts';
import { isConfigured } from '../../tooling/mail/oauth.ts';
import { llmSettings } from './computations/key-in-force.ts';
import { operation } from '../operation.ts';
import { organizationsOf } from '../access/state/members.ts';
import { startsNow } from '../access/state/settings.ts';
import type { Actor, Transacted } from '../world.ts';

/** The organisation as a member sees it; its model and whether it has a key are the administrators' business. */
function organizationSeenBy({ membership, organization }: Actor, starting: boolean): Organization {
  const admin = membership.role === 'admin';
  return {
    id: organization.id,
    name: organization.name,
    writing: organization.automation,
    workflow: organization.workflow,
    putsBack: !organization.archive_one_way,
    boardKeys: organization.board_keys,
    starting,
    model: admin ? organization.model || '' : undefined,
    hasKey: admin ? Boolean(organization.openrouter_key_enc) : undefined,
  };
}

/** The member's own settings, with the model in force in their organisation and whether a key is. */
function settingsOf({ config, vault }: Pick<Transacted, 'config' | 'vault'>, { member, organization }: Actor) {
  const { apiKey, model } = llmSettings(organization, { config, vault });
  return {
    language: member.language,
    signature: member.signature,
    model,
    hasKey: Boolean(apiKey),
  };
}

export const readProfile = operation({
  name: 'ReadProfile',
  call: async ({ db, config, vault }, actor: Actor): Promise<Profile> => ({
    email: actor.member.email,
    name: actor.member.name,
    organization: organizationSeenBy(actor, await startsNow(db, actor.organization.id)),
    role: actor.membership.role,
    operator: actor.member.operator,
    organizations: await organizationsOf(db, actor.member.id),
    ...settingsOf({ config, vault }, actor),
    oauth: { google: isConfigured(config, 'google'), microsoft: isConfigured(config, 'microsoft') },
    privacy: PRIVACY,
    retentionDays: config.retentionDays,
  }),
});
