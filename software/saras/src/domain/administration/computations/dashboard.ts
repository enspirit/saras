// The figures of the administration page, computed from what is read of the installation: the
// rows of each organisation and membership, and the moment each account was made. Pure: no
// database, and no clock of its own, `now` is given.
import type { AdministratorFigures, Administration, Kpis, OrganizationFigures } from '../../../../shared/administration.ts';
import type { Role } from '../../../../shared/member.ts';
import type { Writing } from '../../../../shared/organization.ts';

/** "New": made within this many days. */
export const NEW_DAYS = 30;
/** "Active" as a member: seen within this many days. */
export const ACTIVE_DAYS = 7;

const DAY_MS = 86_400_000;

/** An organisation as read: its own columns, and what is counted of it. */
export interface OrganizationRead {
  id: number;
  name: string;
  createdAt: Date;
  writing: Writing;
  hasKey: boolean;
  sharedMailboxes: number;
  personalMailboxes: number;
  prompts: number;
  promptsWithAdvice: number;
  repliesSent: number;
}

/** A membership as read: the person, their address and their role in the organisation, and when they were last seen there. */
export interface MembershipRead {
  organizationId: number;
  organization: string;
  userId: number;
  name: string;
  email: string;
  role: Role;
  joinedAt: Date;
  seenAt: Date | null;
}

/** Whether a moment is within the last `days` days before `now`; a moment that never came is not. */
export const withinDays = (moment: Date | null, days: number, now: Date): boolean => moment !== null && moment.getTime() >= now.getTime() - days * DAY_MS;

/** How many of the moments are within the last `days` days before `now`. */
export const countWithin = (moments: (Date | null)[], days: number, now: Date): number => moments.filter((moment) => withinDays(moment, days, now)).length;

/** The most recent of the moments, or none when there is none. */
const latest = (moments: (Date | null)[]): Date | null => moments.reduce<Date | null>((most, moment) => (moment && (!most || moment > most) ? moment : most), null);

const iso = (moment: Date | null): string | null => moment?.toISOString() ?? null;

/** Each organisation, with how many members and administrators it has, and when one of them was last seen there. */
export function organizationFigures(organizations: OrganizationRead[], memberships: MembershipRead[]): OrganizationFigures[] {
  return organizations.map((organization) => {
    const members = memberships.filter((m) => m.organizationId === organization.id);
    return {
      id: organization.id,
      name: organization.name,
      createdAt: organization.createdAt.toISOString(),
      lastSeenAt: iso(latest(members.map((m) => m.seenAt))),
      writing: organization.writing,
      hasKey: organization.hasKey,
      members: members.length,
      administrators: members.filter((m) => m.role === 'admin').length,
      sharedMailboxes: organization.sharedMailboxes,
      personalMailboxes: organization.personalMailboxes,
      prompts: organization.prompts,
      promptsWithAdvice: organization.promptsWithAdvice,
      repliesSent: organization.repliesSent,
    };
  });
}

/** The administrators of every organisation, each with the address they sign in with; a member who is not one is not told. */
export const administratorFigures = (memberships: MembershipRead[]): AdministratorFigures[] =>
  memberships
    .filter((m) => m.role === 'admin')
    .map((m) => ({
      organizationId: m.organizationId,
      organization: m.organization,
      id: m.userId,
      name: m.name,
      email: m.email,
      joinedAt: m.joinedAt.toISOString(),
      lastSeenAt: iso(m.seenAt),
    }));

/** The headline figures, from the same rows: `accounts` is the moment each account was made. */
export function kpisOf(now: Date, organizations: OrganizationRead[], memberships: MembershipRead[], accounts: Date[]): Kpis {
  return {
    organizations: organizations.length,
    organizationsNew: countWithin(organizations.map((o) => o.createdAt), NEW_DAYS, now),
    organizationsActive: countWithin(organizations.map((o) => latest(memberships.filter((m) => m.organizationId === o.id).map((m) => m.seenAt))), NEW_DAYS, now),
    accounts: accounts.length,
    accountsNew: countWithin(accounts, NEW_DAYS, now),
    membersActive: countWithin(memberships.map((m) => m.seenAt), ACTIVE_DAYS, now),
    mailboxes: organizations.reduce((sum, o) => sum + o.sharedMailboxes + o.personalMailboxes, 0),
    repliesSent: organizations.reduce((sum, o) => sum + o.repliesSent, 0),
  };
}

/** Everything the administration page shows, from the rows read. */
export function administrationOf(now: Date, rows: { organizations: OrganizationRead[]; memberships: MembershipRead[]; accounts: Date[] }): Administration {
  return {
    generatedAt: now.toISOString(),
    kpis: kpisOf(now, rows.organizations, rows.memberships, rows.accounts),
    organizations: organizationFigures(rows.organizations, rows.memberships),
    administrators: administratorFigures(rows.memberships),
  };
}
