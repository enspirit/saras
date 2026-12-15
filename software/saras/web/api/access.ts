// Access: creating the organisation, signing in and out, invitations, members and their roles,
// passwords, and leaving. One function per operation of tests/operations, and the lists they act on.
import type { Admitted, PasswordResetLink } from '../../shared/access.ts';
import type { Invitation, InvitationOpened, LookAsked, LookedIn, Member, NewInvitation, WhatVisitorsAreTold } from '../../shared/member.ts';
import { api } from '../api.ts';
import { operation } from '../operation.ts';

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
export const createOrganization = operation({ name: 'CreateOrganization', forgets: 'everything', call: (details: SignInDetails) => api<Admitted>('POST', '/auth/signup', details) });
export const signIn = operation({ name: 'SignIn', forgets: 'everything', call: (details: SignInDetails) => api<Admitted>('POST', '/auth/login', details) });
/** The code of the authenticator app, or a recovery code: what a sign-in that waits for a second factor needs. */
export const giveSecondFactor = operation({ name: 'GiveSecondFactor', forgets: 'everything', call: (code: string) => api<Admitted>('POST', '/auth/second-factor', { code }) });

/** A lost password: asking for a link by email, seeing whose password a link is for, and choosing the new one. */
export const requestPasswordReset = operation({ name: 'RequestPasswordReset', call: (email: string) => api('POST', '/auth/password-reset', { email }) });
export const checkPasswordReset = (token: string): Promise<{ email: string }> => api<{ email: string }>('POST', '/auth/password-reset/check', { token });
export const resetPassword = operation({ name: 'ResetPassword', call: (token: string, password: string) => api('PUT', '/auth/password-reset', { token, password }) });
export const signOut = operation({ name: 'SignOut', forgets: 'everything', call: () => api('POST', '/auth/logout') });

/** Whom the invitation is for, in which organisation, and whether they have an account already. */
export const checkInvitation = (token: string): Promise<InvitationOpened> => api<InvitationOpened>('POST', '/invitations/check', { token });
/** By somebody who has an account, signed in with the address the invitation is to. */
export const joinOrganization = operation({ name: 'JoinOrganization', forgets: 'everything', call: (token: string) => api('POST', '/invitations/join', { token }) });
export const acceptInvitation = operation({ name: 'AcceptInvitation', forgets: 'everything', call: (accepted: { token: string; password: string; name: string; language: string }) => api<Admitted>('POST', '/invitations/accept', accepted) });
export const readInvitations = (): Promise<Invitation[]> => api<Invitation[]>('GET', '/invitations');
export const inviteMember = operation({ name: 'InviteMember', call: (email: string, role: string) => api<NewInvitation>('POST', '/invitations', { email, role }) });
export const revokeInvitation = operation({ name: 'RevokeInvitation', call: (id: number) => api('DELETE', `/invitations/${id}`) });

export const readMembers = (): Promise<Member[]> => api<Member[]>('GET', '/members');
export const appointAdministrator = operation({ name: 'AppointAdministrator', forgets: 'everything', call: (id: number) => api('PUT', `/members/${id}`, { role: 'admin' }) });
export const removeAdministratorRole = operation({ name: 'RemoveAdministratorRole', forgets: 'everything', call: (id: number) => api('PUT', `/members/${id}`, { role: 'user' }) });
export const deleteMember = operation({ name: 'DeleteMember', forgets: 'everything', call: (id: number) => api('DELETE', `/members/${id}`) });
/** For a member who lost their password: a link to hand them. For one who lost their authenticator app: their second factor is taken away. */
export const createPasswordResetLink = operation({ name: 'CreatePasswordResetLink', call: (id: number) => api<PasswordResetLink>('POST', `/members/${id}/password-reset`) });
export const resetSecondFactor = operation({ name: 'ResetSecondFactor', call: (id: number) => api('DELETE', `/members/${id}/second-factor`) });

export const changePassword = operation({ name: 'ChangePassword', call: (current: string, next: string) => api('PUT', '/auth/password', { current, next }) });
export const deleteOwnAccount = operation({ name: 'DeleteOwnAccount', forgets: 'everything', call: (password: string) => api('DELETE', '/me', { password }) });
/** What a person does of their own memberships: another organisation started, the one their browser acts in chosen, the one it acts in left. */
export const startOrganization = operation({ name: 'StartOrganization', forgets: 'everything', call: (name: string) => api('POST', '/organizations', { name }) });
/** LookIn: that the member looks at a place now is kept, and they are told when their last visit to it ended. */
export const lookIn = operation({ name: 'LookIn', call: (asked: LookAsked = {}) => api<LookedIn>('PUT', '/me/look', asked) });
export const chooseOrganization = operation({ name: 'ChooseOrganization', forgets: 'everything', call: (id: number) => api('PUT', '/me/organization', { id }) });
export const leaveOrganization = operation({ name: 'LeaveOrganization', forgets: 'everything', call: (password: string) => api('DELETE', '/me/membership', { password }) });
/** `name` is the organisation's, typed as it is: the server checks it. */
export const deleteOrganization = operation({ name: 'DeleteOrganization', forgets: 'everything', call: (password: string, name: string) => api('DELETE', '/organization', { password, name }) });
