// The administration page: the figures of the whole installation, for its operators. The words are in
// the translation files; the figures come from the server, and are only shown here.
import type { AdministratorFigures, Administration, Kpis, OrganizationFigures } from '../../shared/administration.ts';
import { readAdministration } from '../api/administration.ts';
import { t } from '../i18n.ts';
import { fmtDay, fmtWhen } from '../i18n/dates.ts';
import { guard } from './actions.ts';
import { shell, toConfiguration } from './shell.ts';
import { Badge } from '../ui/atoms/badge.ts';
import { Muted } from '../ui/atoms/text.ts';
import type { Child } from '../ui/dom.ts';
import { Card } from '../ui/molecules/card.ts';
import { PageHeader } from '../ui/molecules/page-header.ts';
import { Stats } from '../ui/molecules/stat.ts';
import { Table } from '../ui/molecules/table.ts';
import { Page } from '../ui/organisms/page.ts';

const yesOrNo = (on: boolean): Child => Badge(on ? t('administration.yes') : t('administration.no'), on ? 'ok' : 'neutral');

/** When someone was last seen: a date, or that nobody was yet. */
const lastActivity = (iso: string | null): Child => (iso ? fmtWhen(iso) : Muted(t('administration.never')));

const writingLabel = (writing: OrganizationFigures['writing']): string => ({ never: t('administration.writings.never'), none: t('administration.writings.none'), fetch: t('administration.writings.fetch') })[writing];

const organizationRow = (o: OrganizationFigures): Child[] => [
  o.name,
  fmtDay(o.createdAt),
  lastActivity(o.lastSeenAt),
  writingLabel(o.writing),
  yesOrNo(o.hasKey),
  o.members,
  o.administrators,
  `${o.sharedMailboxes} / ${o.personalMailboxes}`,
  `${o.prompts} (${o.promptsWithAdvice})`,
  o.repliesSent,
];

const administratorRow = (a: AdministratorFigures): Child[] => [a.organization, a.name || Muted(t('administration.noName')), a.email, fmtDay(a.joinedAt), lastActivity(a.lastSeenAt)];

const tiles = (kpis: Kpis) => [
  { label: t('administration.kpis.organizations'), value: kpis.organizations, detail: t('administration.kpis.organizationsNew', { count: kpis.organizationsNew }) },
  { label: t('administration.kpis.organizationsActive'), value: kpis.organizationsActive, detail: t('administration.kpis.organizationsActiveDetail') },
  { label: t('administration.kpis.accounts'), value: kpis.accounts, detail: t('administration.kpis.accountsNew', { count: kpis.accountsNew }) },
  { label: t('administration.kpis.membersActive'), value: kpis.membersActive, detail: t('administration.kpis.membersActiveDetail') },
  { label: t('administration.kpis.mailboxes'), value: kpis.mailboxes },
  { label: t('administration.kpis.repliesSent'), value: kpis.repliesSent },
];

const organizationsCard = (organizations: OrganizationFigures[]): Child =>
  Card({ title: t('administration.organizations') },
    Table({ columns: [t('administration.organization'), t('administration.created'), t('administration.lastSeen'), t('administration.writing'), t('administration.hasKey'), t('administration.memberCount'), t('administration.administratorCount'), t('administration.mailboxCount'), t('administration.promptCount'), t('administration.replies')], foot: Muted(t('administration.organizationsLegend')), stacked: 'titled' },
      organizations.map(organizationRow)));

const administratorsCard = (administrators: AdministratorFigures[]): Child =>
  Card({ title: t('administration.administrators') },
    Table({ columns: [t('administration.organization'), t('administration.name'), t('administration.email'), t('administration.joined'), t('administration.lastSeen')], stacked: 'titled' },
      administrators.map(administratorRow)));

const header = (figures: Administration): Child =>
  PageHeader({ title: t('administration.title'), back: toConfiguration(), intro: [t('administration.intro'), ' ', Muted(t('administration.asOf', { when: fmtWhen(figures.generatedAt) }))] });

/** The figures of the installation, then its organisations, then the administrators of each. */
export const administrationPage = guard(async () => {
  const figures = await readAdministration();
  shell(Page(header(figures), Stats(tiles(figures.kpis)), organizationsCard(figures.organizations), administratorsCard(figures.administrators)));
});
