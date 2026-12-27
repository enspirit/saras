// The mail hosts members sign in at, Google and Microsoft, and where this server reaches them:
// at their own addresses, which are written where they are used, or, in a stack that must reach
// no real host, at a stand-in on this machine that answers for them (MAIL_HOSTS_STAND_IN_URL,
// world/mailhost, decision 0040).
import type { Fetch } from '../fetch.ts';

/** Where a sign-in is begun and answered, and where a mailbox of theirs is read. */
const HOSTS = new Set(['accounts.google.com', 'oauth2.googleapis.com', 'gmail.googleapis.com', 'login.microsoftonline.com', 'graph.microsoft.com']);

/** Pure. An address of a mail host as it is, or the same at the stand-in, under the name of the host. Any other address is left alone. */
export function atStandIn(standIn: string, address: string): string {
  if (!standIn) return address;
  const { host, pathname, search } = new URL(address);
  return HOSTS.has(host) ? `${standIn}/${host}${pathname}${search}` : address;
}

/** Where a member's browser may be sent to sign in: these pages, and no other. The slash that ends them ends the name of the host. */
const SIGN_IN_PAGES = ['https://accounts.google.com/', 'https://login.microsoftonline.com/'];

/** Pure. Whether an address is one a member signs in at: a page of Google or Microsoft, or the same at the stand-in where one is set. */
export const isSignInPage = (standIn: string, address: string): boolean => SIGN_IN_PAGES.some((page) => address.startsWith(atStandIn(standIn, page)));

/**
 * What this server reaches other hosts with: fetch, or fetch that finds the mail hosts at their
 * stand-in. With a stand-in no request leaves for a mail host itself: one that is not an address,
 * which could not be sent on whole, is refused.
 */
export const reaching = (standIn: string, fetchImpl: Fetch = fetch): Fetch =>
  standIn ? (input, init) => (input instanceof Request ? fetchImpl(notToAMailHost(standIn, input), init) : fetchImpl(atStandIn(standIn, String(input)), init)) : fetchImpl;

function notToAMailHost(standIn: string, request: Request): Request {
  if (atStandIn(standIn, request.url) !== request.url) throw new Error('a mail host is reached by its address: a stand-in is set, and this request would have left for the host itself');
  return request;
}
