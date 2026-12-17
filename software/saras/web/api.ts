/**
 * The HTTP API as the browser sees it: one typed call function. What the server can be asked
 * for is in ./api/, one file per area of tests/operations, each function named after its operation.
 */

import type { Problem } from '../shared/problem.ts';
import { hasMessage, t } from './i18n.ts';

export class ApiError extends Error {
  status: number;
  /** The server's message code, when it gave one. */
  code: string | null;

  constructor(message: string, status: number, code: string | null = null) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

/** The code of a request that reached no server: no connection, or a server that is down. */
const OFFLINE = 'offline';

export async function api<T = unknown>(method: 'GET' | 'POST' | 'PUT' | 'DELETE', path: string, body?: unknown): Promise<T> {
  const res = await fetch(`/api${path}`, {
    method,
    headers: method === 'GET' ? {} : { 'content-type': 'application/json' },
    body: method === 'GET' ? undefined : JSON.stringify(body || {}),
  }).catch(() => {
    // The server was not reached: said in our words, not in the browser's.
    throw new ApiError(t('common.offline'), 0, OFFLINE);
  });
  const data = (await res.json().catch(() => ({}))) as Refused;
  if (!res.ok) throw refusal(res, data);
  return data as T;
}

/** What the server says of a request it refused. */
type Refused = { error?: string; code?: string; params?: Problem['params'] };

/** The error of a request refused, in the user's language. */
function refusal(res: Response, data: Refused): ApiError {
  const text = data.code ? problemText({ code: data.code, params: data.params || {}, message: data.error || '' }) : data.error;
  return new ApiError(text || t('common.httpError', { status: res.status }), res.status, data.code ?? null);
}

/** What the server answers as bytes, a file, rather than JSON; refused as any request is. */
export async function apiBytes(path: string): Promise<Blob> {
  const res = await fetch(`/api${path}`);
  if (!res.ok) throw refusal(res, (await res.json().catch(() => ({}))) as Refused);
  return res.blob();
}

/** A server message in the user's language, or its English text when it has no translation. */
export function problemText(problem: Problem): string {
  const key = `server.${problem.code}`;
  return hasMessage(key) ? t(key, problem.params) : problem.message;
}

/**
 * True for the error of a request refused because the session is over. Told by its code, not
 * by the 401 status, which a wrong password also gets.
 */
export const isSignedOut = (e: unknown): boolean => e instanceof ApiError && e.code === 'auth.signedOut';

/** True for the error of a request that reached no server. */
export const isOffline = (e: unknown): boolean => e instanceof ApiError && e.code === OFFLINE;
