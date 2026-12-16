// Mailboxes: connecting one, renewing its access, choosing the folder to watch, fetching it,
// disconnecting it. One function per operation of tests/operations.
import type { FetchResult, MailFolder, MailHost, Mailbox, MailboxServers, WhatIsFetched } from '../../shared/mailbox.ts';
import { api } from '../api.ts';
import { operation } from '../operation.ts';
import { kept } from '../kept.ts';

/** What "Test and connect" sends for a mailbox reached by its servers. */
export interface MailboxByServers {
  email: string;
  displayName: string;
  username: string;
  password: string;
  imapHost: string;
  imapPort: number;
  imapSecure: boolean;
  smtpHost: string;
  smtpPort: number;
  smtpSecure: boolean;
  shared: boolean;
}

/** Kept by the browser between pages, until the member changes a setting (../kept.ts). */
export const readMailboxes: () => Promise<Mailbox[]> = kept('mailboxes', () => api<Mailbox[]>('GET', '/mailboxes'));
/** The folders of a mailbox, asked of its provider. */
export const readFolders = (id: number): Promise<MailFolder[]> => api<MailFolder[]>('GET', `/mailboxes/${id}/folders`);
/** Who hosts the mail of an address, asked of its domain. */
export const readMailHost = (address: string): Promise<MailHost> => api<MailHost>('GET', `/mail/host?email=${encodeURIComponent(address)}`);
export const connectMailboxByServers = operation({ name: 'ConnectMailboxByServers', forgets: ['mailboxes'], call: (mailbox: MailboxByServers) => api('POST', '/mailboxes/imap', mailbox) });
/** Where the browser goes to connect a mailbox by signing in at its host, or with `renew` to give one access again. */
export const hostSignInAddress = (kind: string, query = ''): string => `/api/oauth/${kind}/start${query}`;
export const renewMailboxCredentials = operation({ name: 'RenewMailboxCredentials', forgets: ['mailboxes'], call: (id: number, password: string) => api('PUT', `/mailboxes/${id}/password`, { password }) });
export const chooseWatchedFolder = operation({ name: 'ChooseWatchedFolder', forgets: ['mailboxes'], call: (id: number, folder: string, fetched: WhatIsFetched) => api('PUT', `/mailboxes/${id}/folder`, { folder, ...fetched }) });
/** The servers a mailbox is reached by, for who manages it; never its password. */
export const readMailboxServers = (id: number): Promise<MailboxServers> => api<MailboxServers>('GET', `/mailboxes/${id}/servers`);
/** ChangeMailboxServers: an empty password keeps the one the mailbox has. */
export const changeMailboxServers = operation({ name: 'ChangeMailboxServers', forgets: ['mailboxes'], call: (id: number, servers: MailboxServers & { password: string }) => api('PUT', `/mailboxes/${id}/servers`, servers) });
/** NameMailbox: the name its replies show to recipients. */
export const nameMailbox = operation({ name: 'NameMailbox', forgets: ['mailboxes'], call: (id: number, displayName: string) => api('PUT', `/mailboxes/${id}/name`, { displayName }) });
/** ShareMailbox: every member of the organisation uses it from then on. */
export const shareMailbox = operation({ name: 'ShareMailbox', forgets: ['mailboxes'], call: (id: number) => api('PUT', `/mailboxes/${id}/shared`) });
export const disconnectMailbox = operation({ name: 'DisconnectMailbox', forgets: ['mailboxes'], call: (id: number) => api('DELETE', `/mailboxes/${id}`) });
/** FetchMailboxFromTheTop: its folders read again from their top, for who manages it. */
export const fetchMailboxFromTheTop = operation({ name: 'FetchMailboxFromTheTop', forgets: ['mailboxes'], call: (id: number) => api<FetchResult>('POST', `/mailboxes/${id}/fetch-from-the-top`) });
export const fetchMailbox = operation({ name: 'FetchMailboxNow', forgets: ['mailboxes'], call: (id: number) => api<FetchResult>('POST', `/mailboxes/${id}/fetch`) });
/** ChooseArchiveFolder: the folder an IMAP mailbox archives in, when a mailbox rule asks it (decision 0098); none: nowhere. */
export const chooseArchiveFolder = operation({ name: 'ChooseArchiveFolder', forgets: ['mailboxes'], call: (id: number, folder: string | null) => api<{ archiveFolder: string | null }>('PUT', `/mailboxes/${id}/archive-folder`, { folder }) });
