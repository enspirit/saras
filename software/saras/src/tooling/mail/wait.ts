// A host that says stop: it is obeyed (decision 0061). What it said is read here, of the answers
// of Gmail and of Microsoft Graph, and thrown or told so that a fetch keeps what it was given and
// leaves the mailbox alone until then.

/** How long a host that said stop without saying until when is left alone. */
export const HOST_WAIT_MS = 300_000;

/** The longest a host is left alone, whatever it says: a mailbox is never frozen by an answer. */
export const HOST_WAIT_MAX_MS = 3_600_000;

/** Thrown by a call a host refused because too much was asked of it: until when it is not to be asked. */
export class HostSaysWait extends Error {
  readonly until: Date;
  constructor(until: Date) {
    super('the mail host asks to wait');
    this.until = until;
  }
}

/** Until when a host asks to wait, from its Retry-After: seconds, or a date; five minutes when it says none that can be read, and never more than an hour. */
export function waitUntil(retryAfter: string | null | undefined, now = Date.now()): Date {
  const seconds = Number(retryAfter);
  if (retryAfter && Number.isFinite(seconds) && seconds >= 0) return new Date(now + Math.min(seconds * 1000, HOST_WAIT_MAX_MS));
  const date = retryAfter ? Date.parse(retryAfter) : NaN;
  return new Date(Number.isNaN(date) || date <= now ? now + HOST_WAIT_MS : Math.min(date, now + HOST_WAIT_MAX_MS));
}

/** Whether an answer is a host saying that too much was asked of it: 429, or a 403 that names a rate or a quota (Gmail). */
export const saysStop = (status: number, body = ''): boolean => status === 429 || (status === 403 && /rateLimit|quota/i.test(body));
