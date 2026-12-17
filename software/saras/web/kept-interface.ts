// What a device keeps of saras, so that the application opens without a connection: the files of the
// interface, and nothing else. Nothing the server answers under /api is kept, a mail least of all:
// the server alone erases what it holds, and could not erase a copy on a device (decision 0101).
// The decisions of the worker (./worker.ts), which carries them out.

/** Whether a request asks for a file of the interface: read, from the address of the application, and not of its API. */
export function asksForInterface(method: string, url: string, origin: string): boolean {
  const asked = new URL(url, origin);
  return method === 'GET' && asked.origin === origin && asked.pathname !== '/api' && !asked.pathname.startsWith('/api/');
}

/** Whether an answer may be kept: a whole one, of this address, that does not say to keep nothing of it. */
export const mayBeKept = (answer: { ok: boolean; type: string; cacheControl: string | null }): boolean =>
  answer.ok && answer.type === 'basic' && !/no-store/i.test(answer.cacheControl ?? '');

/** Of what a page loaded, what the device keeps: the files of the interface, each once, without what follows a `#`. */
export const toKeep = (loaded: string[], origin: string): string[] =>
  [...new Set(loaded.filter((url) => asksForInterface('GET', url, origin)).map((url) => new URL(url, origin)).map((url) => url.pathname + url.search))];
