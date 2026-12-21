// The administration page: the figures of the whole installation, for its operators. Each
// organisation's administrators are told with their address, so that an operator can reach
// them; no other member's address is told, nor anything of a mail.
import type { Writing } from './organization.ts';

/** The headline figures. "New" is within the last thirty days; "active" is an organisation in which a member was seen within thirty days, and a member one seen within seven. */
export interface Kpis {
  organizations: number;
  organizationsNew: number;
  /** Organisations in which a member was seen within the last thirty days. */
  organizationsActive: number;
  /** Accounts: one per address that signs in. */
  accounts: number;
  accountsNew: number;
  /** Members (of an organisation, a person may be one of several) seen in it within the last seven days. */
  membersActive: number;
  mailboxes: number;
  repliesSent: number;
}

/** One organisation: when it was made, how it writes, whether it has a key of its own, and how many of each it has. */
export interface OrganizationFigures {
  id: number;
  name: string;
  createdAt: string;
  /** When one of its members was last seen in it; null when none was. */
  lastSeenAt: string | null;
  writing: Writing;
  hasKey: boolean;
  members: number;
  administrators: number;
  /** Mailboxes the organisation shares: managed by its administrators. */
  sharedMailboxes: number;
  /** Mailboxes that belong to one member each. */
  personalMailboxes: number;
  /** Its ready replies (prompts), whoever wrote them. */
  prompts: number;
  /** Of those, the ones with advice for the AI. */
  promptsWithAdvice: number;
  repliesSent: number;
}

/** An administrator of an organisation, with the address they sign in with. */
export interface AdministratorFigures {
  organizationId: number;
  organization: string;
  id: number;
  /** How the other members see this person; empty until given. */
  name: string;
  email: string;
  joinedAt: string;
  /** When they were last seen in the organisation; null when they were not. */
  lastSeenAt: string | null;
}

export interface Administration {
  /** When these figures were read. */
  generatedAt: string;
  kpis: Kpis;
  organizations: OrganizationFigures[];
  administrators: AdministratorFigures[];
}
