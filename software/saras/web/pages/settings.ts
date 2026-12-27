// Settings, in five tabs: one's own, the organisations one is a member of, the settings of the
// one worked in (administrators), the AI with what the product guarantees about it, and the AI agents one lets read a board.

import type { Profile } from '../../shared/member.ts';
import { t } from '../i18n.ts';
import { guard } from './actions.ts';
import { organisationSettings } from './organisation-settings.ts';
import { agents } from './agents.ts';
import { aiAndPrivacy } from './ai-and-privacy.ts';
import { shell, toConfiguration } from './shell.ts';
import { publicInfo } from './visitor-screen.ts';
import { yourOrganisations } from './your-organisations.ts';
import { yourSettings } from './your-settings.ts';
import { isAdmin, refreshMe } from '../session.ts';
import type { Child } from '../ui/dom.ts';
import { PageHeader } from '../ui/molecules/page-header.ts';
import { Tabs } from '../ui/molecules/tabs.ts';
import { Page } from '../ui/organisms/page.ts';

type SettingsTab = 'you' | 'organisations' | 'organisation' | 'ai' | 'agents';

const settingsTabs = (tab: SettingsTab): HTMLElement => Tabs([
  { label: t('settings.you'), href: '#/settings', current: tab === 'you' },
  { label: t('organization.yours'), href: '#/settings/organisations', current: tab === 'organisations' },
  ...(isAdmin() ? [{ label: t('organization.title'), href: '#/settings/organisation', current: tab === 'organisation' }] : []),
  { label: t('settings.aiPrivacy'), href: '#/settings/ai', current: tab === 'ai' },
  { label: t('agents.title'), href: '#/settings/agents', current: tab === 'agents' },
]);

/** Which tab an address leads to. The old address of the privacy tab still leads to it. */
function tabAt(part: string): SettingsTab {
  if (part === 'privacy') return 'ai';
  if (part === 'organisation') return isAdmin() ? part : 'you';
  return part === 'ai' || part === 'agents' || part === 'organisations' ? part : 'you';
}

const CONTENT: Record<SettingsTab, (who: Profile) => Child | Promise<Child>> = {
  you: yourSettings, organisation: organisationSettings, ai: aiAndPrivacy, agents, organisations: async (who) => yourOrganisations(who, await publicInfo()),
};

/** Settings: each part under its tab. */
export const settingsPage = guard(async (part: string = '') => {
  const who = await refreshMe();
  const tab = tabAt(part);
  shell(Page(PageHeader({ title: t('settings.title'), back: toConfiguration() }), settingsTabs(tab), await CONTENT[tab](who)));
});
