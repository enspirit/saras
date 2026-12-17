// The service worker: what lets a browser install saras, and open it without a connection. It asks the
// server first, always, so that a new version is the one shown; what it kept answers only when the
// server cannot be reached. What it keeps is decided in ./kept-interface.ts: never an answer of the API.
// Bundled alone to public/js/worker.js, and served as /sw.js (decision 0101).
import { asksForInterface, mayBeKept, toKeep } from './kept-interface.ts';

/** What the build says of itself (scripts/build.ts): a mark of the interface it bundled, which changes when a file of it does. */
declare const BUILD: string;
/** The caches of this worker are named so; the one of this build holds the files of the interface, by their address. */
const CACHES = 'saras-interface-';
const KEPT = CACHES + BUILD;

interface Lasting { waitUntil(done: Promise<unknown>): void }
interface Asked extends Lasting { request: Request; respondWith(answer: Promise<Response>): void }
interface Told extends Lasting { data?: { keep?: string[] } }
interface WorkerScope {
  location: Location;
  skipWaiting(): Promise<void>;
  clients: { claim(): Promise<void> };
  addEventListener(type: 'install' | 'activate', listener: (event: Lasting) => void): void;
  addEventListener(type: 'fetch', listener: (event: Asked) => void): void;
  addEventListener(type: 'message', listener: (event: Told) => void): void;
}
const worker = self as unknown as WorkerScope;
const { origin } = worker.location;

/** Keeps an answer of the server, when it may be. */
async function keep(request: Request, answer: Response): Promise<void> {
  if (!mayBeKept({ ok: answer.ok, type: answer.type, cacheControl: answer.headers.get('cache-control') })) return;
  await (await caches.open(KEPT)).put(request, answer.clone());
}

/** What was kept for a request: the page itself, for any address of the application. */
async function kept(request: Request): Promise<Response> {
  const cache = await caches.open(KEPT);
  const page = request.mode === 'navigate' ? await cache.match('/') : undefined;
  return (await cache.match(request)) ?? page ?? Response.error();
}

/** The server's answer, kept for later; what was kept, when the server cannot be reached. */
async function answerTo(request: Request): Promise<Response> {
  try {
    const answer = await fetch(request);
    await keep(request, answer).catch(() => {});
    return answer;
  } catch {
    return kept(request);
  }
}

/** Keeps what a page says it loaded and the worker has not: what was loaded before the worker was there. */
async function keepToo(loaded: string[]): Promise<void> {
  const cache = await caches.open(KEPT);
  const have = (await cache.keys()).map((request) => new URL(request.url)).map((url) => url.pathname + url.search);
  const missing = toKeep(loaded, origin).filter((path) => !have.includes(path));
  await Promise.all(missing.map((path) => fetch(path).then((answer) => keep(new Request(path), answer)).catch(() => {})));
}

/** Forgets what the builds before this one kept: the interface of another version. */
async function forgetOlderBuilds(): Promise<void> {
  const older = (await caches.keys()).filter((name) => name.startsWith(CACHES) && name !== KEPT);
  await Promise.all(older.map((name) => caches.delete(name)));
}

// A new worker takes over at once: it holds no state a page could rely on.
worker.addEventListener('install', (event) => event.waitUntil(worker.skipWaiting()));
worker.addEventListener('activate', (event) => event.waitUntil(forgetOlderBuilds().then(() => worker.clients.claim())));
worker.addEventListener('fetch', (event) => {
  if (asksForInterface(event.request.method, event.request.url, origin)) event.respondWith(answerTo(event.request));
});
worker.addEventListener('message', (event) => {
  if (Array.isArray(event.data?.keep)) event.waitUntil(keepToo(event.data.keep));
});
