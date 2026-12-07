// A person, their membership of an organisation, and an invitation to become a member.
import type { Role } from '../../../shared/member.ts';

export type { Role } from '../../../shared/member.ts';

/** A person: what they sign in with, and what is theirs whatever the organisation. Their organisation and their role are their membership's. */
export interface UserRow {
  id: number;
  email: string;
  password_hash: string;
  /** Language of the interface as the user last used it: what the server writes for them follows it. */
  language: string;
  /** How the other members see this person; empty until given, the address then stands for it. */
  name: string;
  model: string | null;
  signature: string;
  openrouter_key_enc: string | null;
  /** Operates the installation: sees its figures on the administration page. Set in the database, never by the interface. */
  operator: boolean;
  /** Their second factor: the secret their authenticator shares with us, sealed; null until they have one. */
  totp_secret_enc: string | null;
  /** The last 30-second step a code was accepted for: a code is good once. */
  totp_last_step: number;
  /** Hashes of the recovery codes they have left, as JSON. */
  recovery_codes_json: string;
  created_at: Date;
}

/** That a person is a member of an organisation, and with which role. */
export interface MembershipRow {
  user_id: number;
  org_id: number;
  role: Role;
  created_at: Date;
}

/** A person as a member of one organisation: with their role in it. */
export type MemberRow = UserRow & Pick<MembershipRow, 'role'>;

export interface InvitationRow {
  id: number;
  org_id: number;
  email: string;
  role: Role;
  token_hash: string;
  created_by: number | null;
  expires_at: Date;
  created_at: Date;
}
