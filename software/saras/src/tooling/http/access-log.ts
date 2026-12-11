// What is logged of a request: that it came, how it was answered and in how long — or that
// whoever asked left before the answer, which is what a gateway giving up (a 504) looks like
// from here. Never its body, its query or its cookies: they hold mail and secrets.
import { randomUUID } from 'node:crypto';
import type { Request, RequestHandler, Response } from 'express';
import { about, log } from '../log.ts';
import { exportSpan, spanIds } from '../events.ts';
import type { SpanIds } from '../events.ts';
import type { Fields } from '../log.ts';

const GIVEN_ID = /^[\w.:-]{1,64}$/;

/** The id a gateway gave the request, so that its log and this one are read together; one of ours otherwise. */
function idOf(req: Request): string {
  const given = req.get('x-request-id') ?? '';
  return GIVEN_ID.test(given) ? given : randomUUID();
}

const isApi = (req: Request): boolean => req.path === '/api' || req.path.startsWith('/api/');

/** The health check of the image asks the public route, every few seconds: what it does is the server's own noise. */
const isProbe = (req: Request): boolean => req.path === '/api/public';

/** The route as it is declared (`/api/mailboxes/:id`), not the address asked for; a file of the interface by its path. */
function routeOf(req: Request): string {
  const declared: unknown = req.route?.path;
  if (typeof declared === 'string') return declared;
  return isApi(req) ? '/api/(unknown)' : req.path.slice(0, 200);
}

/** Who asked, as numbers: a member and an organisation are never named in a log. */
function askedBy(req: Request): Fields {
  const { user, org } = req as Partial<Pick<Request, 'user' | 'org'>>;
  return { member: user?.id, organization: org?.id };
}

/** An API answer is info, a failure of the server a warning; the files of the interface and the health check are many and tell little: debug. */
function levelOf(req: Request, status: number): 'debug' | 'info' | 'warn' {
  if (status >= 500) return 'warn';
  return isApi(req) && req.path !== '/api/public' ? 'info' : 'debug';
}

/** The outcome of an answer, as the events name it: ok, refused for what the client asked, failed for what the server did. */
const outcomeOf = (status: number): 'ok' | 'refused' | 'failed' => (status < 400 ? 'ok' : status < 500 ? 'refused' : 'failed');

function ended(req: Request, res: Response, started: number, ids: SpanIds): void {
  const what = { method: req.method, route: routeOf(req), ms: Date.now() - started, ...askedBy(req) };
  if (res.writableFinished) log[isProbe(req) ? 'trace' : levelOf(req, res.statusCode)]('api.ended', { ...what, status: res.statusCode, outcome: outcomeOf(res.statusCode) });
  else log.warn('api.ended', { ...what, outcome: 'unanswered' });
  // The request is the root of its tree: a span of its own, from its arrival to its answer.
  exportSpan('api', ids, { ...what, status: res.statusCode, outcome: outcomeOf(res.statusCode), ...(isProbe(req) ? { probe: true } : {}) }, started, res.statusCode >= 500 || !res.writableFinished);
}

export const accessLog: RequestHandler = (req, res, next) => {
  const started = Date.now();
  const id = idOf(req);
  res.set('x-request-id', id);
  // An event is emitted outside of what the request runs in: the id is given again.
  // The health check is asked every few seconds: its lines are trace, and so is what it runs (probe, decision 0062).
  const ids = spanIds();
  const scope = { ...ids, req: id, ...(isProbe(req) ? { probe: true } : {}) };
  res.once('close', () => about(scope, () => ended(req, res, started, ids)));
  about(scope, () => {
    log.trace('api.started', { method: req.method, route: isApi(req) ? '/api/…' : req.path.slice(0, 200) });
    next();
  });
};
