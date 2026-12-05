// Access: creating the organisation, signing in and out, invitations, members and their roles,
// passwords, and leaving. One function per operation of tests/operations, and the lists they act on.
import type { Admitted, PasswordResetLink } from '../../shared/access.ts';
import type { Invitation, InvitationOpened, Member, NewInvitation, WhatVisitorsAreTold } from '../../shared/member.ts';
import { api } from '../api.ts';

/** What the sign-in form sends; the organisation and the name count only when one is created. */
export interface SignInDetails {
  email: string;
  password: string;
  organization: string;
  name: string;
  language: string;
}

/** What the installation says of itself to a visitor. */
export const readPublicInfo = (): Promise<WhatVisitorsAreTold> => api<WhatVisitorsAreTold>('GET', '/public');
export const createOrganization = (details: SignInDetails): Promise<Admitted> => api<Admitted>('POST', '/auth/signup', details);
export const signIn = (details: SignInDetails): Promise<Admitted> => api<Admitted>('POST', '/auth/login', details);
/** The code of the authenticator app, or a recovery code: what a sign-in that waits for a second factor needs. */
export const giveSecondFactor = (code: string): Promise<Admitted> => api<Admitted>('POST', '/auth/second-factor', { code });

/** A lost password: asking for a link by email, seeing whose password a link is for, and choosing the new one. */
export const requestPasswordReset = (email: string): Promise<unknown> => api('POST', '/auth/password-reset', { email });
export const checkPasswordReset = (token: string): Promise<{ email: string }> => api<{ email: string }>('POST', '/auth/password-reset/check', { token });
export const resetPassword = (token: string, password: string): Promise<unknown> => api('PUT', '/auth/password-reset', { token, password });
export const signOut = (): Promise<unknown> => api('POST', '/auth/logout');

/** Whom the invitation is for, in which organisation, and whether they have an account already. */
export const checkInvitation = (token: string): Promise<InvitationOpened> => api<InvitationOpened>('POST', '/invitations/check', { token });
/** By somebody who has an account, signed in with the address the invitation is to. */
export const joinOrganization = (token: string): Promise<unknown> => api('POST', '/invitations/join', { token });
export const acceptInvitation = (accepted: { token: string; password: string; name: string; language: string }): Promise<Admitted> =>
  api<Admitted>('POST', '/invitations/accept', accepted);
export const readInvitations = (): Promise<Invitation[]> => api<Invitation[]>('GET', '/invitations');
export const inviteMember = (email: string, role: string): Promise<NewInvitation> => api<NewInvitation>('POST', '/invitations', { email, role });
export const revokeInvitation = (id: number): Promise<unknown> => api('DELETE', `/invitations/${id}`);

export const readMembers = (): Promise<Member[]> => api<Member[]>('GET', '/members');
export const appointAdministrator = (id: number): Promise<unknown> => api('PUT', `/members/${id}`, { role: 'admin' });
export const removeAdministratorRole = (id: number): Promise<unknown> => api('PUT', `/members/${id}`, { role: 'user' });
export const deleteMember = (id: number): Promise<unknown> => api('DELETE', `/members/${id}`);
/** For a member who lost their password: a link to hand them. For one who lost their authenticator app: their second factor is taken away. */
export const createPasswordResetLink = (id: number): Promise<PasswordResetLink> => api<PasswordResetLink>('POST', `/members/${id}/password-reset`);
export const resetSecondFactor = (id: number): Promise<unknown> => api('DELETE', `/members/${id}/second-factor`);

export const changePassword = (current: string, next: string): Promise<unknown> => api('PUT', '/auth/password', { current, next });
export const deleteOwnAccount = (password: string): Promise<unknown> => api('DELETE', '/me', { password });
/** What a person does of their own memberships: another organisation started, the one their browser acts in chosen, the one it acts in left. */
export const startOrganization = (name: string): Promise<unknown> => api('POST', '/organizations', { name });
export const chooseOrganization = (id: number): Promise<unknown> => api('PUT', '/me/organization', { id });
export const leaveOrganization = (password: string): Promise<unknown> => api('DELETE', '/me/membership', { password });
/** `name` is the organisation's, typed as it is: the server checks it. */
export const deleteOrganization = (password: string, name: string): Promise<unknown> => api('DELETE', '/organization', { password, name });
