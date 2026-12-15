// A member of an organisation, an invitation to become one, and what a member is told about themselves.
import type { Organization } from './organization.ts';

export type Role = 'admin' | 'user';

/** A member, as the administrators see them. */
export interface Member {
  id: number;
  email: string;
  /** How the other members see this person; empty until given. */
  name: string;
  role: Role;
  createdAt: string;
  /** Number of personal mailboxes they connected. */
  mailboxes: number;
  /** Whether they have set their second factor up. */
  secondFactor: boolean;
}

export interface Invitation {
  id: number;
  email: string;
  role: Role;
  expiresAt: string;
  expired: boolean;
}

/** Returned once, when the invitation is created: the link cannot be shown again. */
export interface NewInvitation {
  id: number;
  email: string;
  link: string;
  validDays: number;
}

/** What opening an invitation link tells: who is invited, where, and whether the address has an account already, which is then signed in with to join. */
export interface InvitationOpened {
  email: string;
  organization: string;
  known: boolean;
}

/** One of the organisations a person is a member of, as they are told it: with what they are there. */
export interface OrganizationOfMine {
  id: number;
  name: string;
  role: Role;
}

/** What a signed-in member is told about themselves, the organisation their browser acts in, those they are a member of, and this server. */
export interface Profile {
  email: string;
  name: string;
  organization: Organization;
  role: Role;
  /** Operates the installation: the administration page is theirs. */
  operator: boolean;
  /** The organisations they are a member of, the one they were a member of first before the others. */
  organizations: OrganizationOfMine[];
  /** The language the server last knew this member to use. */
  language: string;
  signature: string;
  /** The model that writes and sorts in their organisation: the one it chose, else the server's. */
  model: string;
  /** A key is in force: the organisation's or the server's. */
  hasKey: boolean;
  /** The mail hosts this server lets members sign in at. */
  oauth: { google: boolean; microsoft: boolean };
  /** The retention policy sent with every request to the AI. */
  privacy: Record<string, unknown>;
  /** Days after which email content is erased; 0 when it is kept. */
  retentionDays: number;
}

/** What anyone may know before signing in. */
export interface WhatVisitorsAreTold {
  allowSignup: boolean;
  /** Whether a lost password can be replaced by a link sent by email; otherwise an administrator gives the link. */
  passwordResetByEmail: boolean;
  /** No account exists yet: the next one created administers the installation. */
  firstAccount: boolean;
  retentionDays: number;
}

/** The place a member looks at: a board they kept, by its number, or the process and its steps; and whether they say they have seen everything there. */
export interface LookAsked {
  board?: number;
  seen?: boolean;
}

/** When the last visit of a member to a place ended, in the organisation their browser acts in, and when the one to the process did: none during the first. */
export interface LookedIn {
  since: string | null;
  process: string | null;
}
