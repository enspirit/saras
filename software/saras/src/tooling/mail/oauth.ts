import type { Config } from '../config.ts';
import type { OAuthKind, OAuthTokens } from '../../domain/model/mailbox.ts';
import { failure } from '../errors.ts';
import type { Fetch } from '../fetch.ts';
import { atStandIn } from './hosts.ts';

/** OAuth 2 authorization-code flow for Google and Microsoft mailboxes. */

type OAuthConfig = Pick<Config, 'baseUrl' | 'google' | 'microsoft'> & Partial<Pick<Config, 'mailHostsStandIn'>>;

interface ProviderSpec {
  authUrl: (config: OAuthConfig) => string;
  tokenUrl: (config: OAuthConfig) => string;
  scope: string;
  extra: Record<string, string>;
}

const PROVIDERS: Record<OAuthKind, ProviderSpec> = {
  google: {
    authUrl: () => 'https://accounts.google.com/o/oauth2/v2/auth',
    tokenUrl: () => 'https://oauth2.googleapis.com/token',
    // gmail.compose is what sends; it covers drafts too, which saras files none of (decision 0045). gmail.modify is what marks read
    // and archives, for what becomes of its emails (decisions 0098, 0100): asked of every mailbox, needed by none to connect.
    scope: 'https://www.googleapis.com/auth/gmail.readonly https://www.googleapis.com/auth/gmail.compose https://www.googleapis.com/auth/gmail.modify',
    extra: { access_type: 'offline', prompt: 'consent' },
  },
  microsoft: {
    authUrl: (c) => `https://login.microsoftonline.com/${c.microsoft.tenant}/oauth2/v2.0/authorize`,
    tokenUrl: (c) => `https://login.microsoftonline.com/${c.microsoft.tenant}/oauth2/v2.0/token`,
    scope: 'offline_access User.Read Mail.ReadWrite Mail.Send',
    extra: { prompt: 'select_account' },
  },
};

/** What lets saras change a Gmail mailbox, for what becomes of its emails: a member who unticks it at Google connects all the same (decision 0098). */
const CHANGING = 'https://www.googleapis.com/auth/gmail.modify';

export const isOAuthKind = (kind: unknown): kind is OAuthKind => typeof kind === 'string' && Object.hasOwn(PROVIDERS, kind);
export const isConfigured = (config: OAuthConfig, kind: OAuthKind): boolean => Boolean(config[kind].clientId && config[kind].clientSecret);
export const redirectUri = (config: OAuthConfig, kind: OAuthKind): string => `${config.baseUrl}/api/oauth/${kind}/callback`;

/** Pure. Where the member's browser is sent: the host itself, or its stand-in where this server is told of one. */
export function authorizationUrl(config: OAuthConfig, kind: OAuthKind, state: string): string {
  const p = PROVIDERS[kind];
  const params = new URLSearchParams({
    client_id: config[kind].clientId,
    redirect_uri: redirectUri(config, kind),
    response_type: 'code',
    scope: p.scope,
    state,
    ...p.extra,
  });
  return `${atStandIn(config.mailHostsStandIn ?? '', p.authUrl(config))}?${params}`;
}

/** The fields of a token endpoint response we read. */
interface TokenResponse {
  access_token?: string;
  refresh_token?: string;
  expires_in?: number | string;
  /** What was actually granted, space-separated: a member may untick part of what is asked. */
  scope?: string;
  error?: string;
  error_description?: string;
}

/** The member granted only part of what was asked: the mailbox could not be read, or replies not filed. */
export class PartialGrant extends Error {}

/** Pure. Whether what was granted lets saras change the mailbox: Microsoft's access always does; Google's, once gmail.modify is granted. */
export const changesGranted = (kind: OAuthKind, granted: string | undefined): boolean => kind !== 'google' || (granted ?? '').split(' ').includes(CHANGING);

/** Google lets a member untick permissions one by one, and says which were granted. Without reading and sending nothing works; without
 * changing, what becomes of its emails alone waits. */
function grantedInFull(kind: OAuthKind, granted: string | undefined): boolean {
  if (kind !== 'google' || !granted) return true;
  const have = new Set(granted.split(' '));
  return PROVIDERS.google.scope.split(' ').every((scope) => scope === CHANGING || have.has(scope));
}

/** What the host says when it grants nothing: told with its own code where it gives one of the standard's (`invalid_grant`: the access it gave is taken back), for who decides by it. */
function notGranted(kind: OAuthKind, body: TokenResponse, status: number): Error {
  const code: Record<string, string> = /^[a-z_]{1,40}$/.test(body.error ?? '') ? { code: String(body.error) } : {};
  return failure(`${kind} OAuth failed: ${body.error_description || body.error || status}`, code);
}

/** What a host granted: the tokens, which are sealed, and whether they let saras change the mailbox, which the mailbox says (decision 0098). */
export interface Granted {
  tokens: OAuthTokens;
  changes: boolean;
}

async function tokenRequest(config: OAuthConfig, kind: OAuthKind, params: Record<string, string>, fetchImpl: Fetch): Promise<Granted> {
  const res = await fetchImpl(PROVIDERS[kind].tokenUrl(config), {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ client_id: config[kind].clientId, client_secret: config[kind].clientSecret, ...params }),
  });
  const body = (await res.json().catch(() => ({}))) as TokenResponse;
  if (!res.ok || !body.access_token) throw notGranted(kind, body, res.status);
  if (!grantedInFull(kind, body.scope)) throw new PartialGrant(`${kind} granted only: ${body.scope}`);
  const tokens = { accessToken: body.access_token, refreshToken: body.refresh_token || null, expiresAt: Date.now() + (Number(body.expires_in) || 3600) * 1000 };
  return { tokens, changes: changesGranted(kind, body.scope) };
}

export const exchangeCode = (config: OAuthConfig, kind: OAuthKind, code: string, fetchImpl: Fetch = fetch) =>
  tokenRequest(config, kind, { grant_type: 'authorization_code', code, redirect_uri: redirectUri(config, kind) }, fetchImpl);

export const refreshTokens = async (config: OAuthConfig, kind: OAuthKind, refreshToken: string, fetchImpl: Fetch = fetch): Promise<OAuthTokens> =>
  (await tokenRequest(config, kind, { grant_type: 'refresh_token', refresh_token: refreshToken }, fetchImpl)).tokens;

const PROFILE_URL: Record<OAuthKind, string> = {
  google: 'https://gmail.googleapis.com/gmail/v1/users/me/profile',
  microsoft: 'https://graph.microsoft.com/v1.0/me?$select=mail,userPrincipalName,displayName',
};

/** What the host itself says went wrong, which names the cause: an API not enabled, a permission missing. */
async function refusalOf(res: Response): Promise<string> {
  const body = (await res.json().catch(() => null)) as { error?: { message?: string } } | null;
  return body?.error?.message ? `${res.status}: ${body.error.message}` : String(res.status);
}

/** Which mailbox did the user just authorize? */
export async function fetchIdentity(kind: OAuthKind, accessToken: string, fetchImpl: Fetch = fetch): Promise<{ email: string; name: string }> {
  const res = await fetchImpl(PROFILE_URL[kind], { headers: { authorization: `Bearer ${accessToken}` } });
  if (!res.ok) throw new Error(`could not read the ${kind} profile (${await refusalOf(res)})`);
  const body = (await res.json()) as { emailAddress?: string; mail?: string; userPrincipalName?: string; displayName?: string };
  return kind === 'google'
    ? { email: String(body.emailAddress).toLowerCase(), name: '' }
    : { email: String(body.mail || body.userPrincipalName).toLowerCase(), name: body.displayName || '' };
}
