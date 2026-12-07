// The HTTP server: the interface's files, and under /api one route per operation or observation.
import express from 'express';
import type { Express, RequestHandler } from 'express';
import helmet from 'helmet';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Sync } from '../../domain/mailboxes/fetch-mailbox.ts';
import { createWorld } from '../../domain/world.ts';
import type { Reach } from '../../domain/world.ts';
import type { Config } from '../config.ts';
import { createPostman } from '../postman.ts';
import type { Postman } from '../postman.ts';
import type { Fetch } from '../fetch.ts';
import { ACCESS } from './access.ts';
import { accessLog } from './access-log.ts';
import { ADMINISTRATION } from './administration.ts';
import { ATTRIBUTES } from './attributes.ts';
import { BOARDS } from './boards.ts';
import { EMAILS } from './emails.ts';
import { MAILBOXES } from './mailboxes.ts';
import { MEMBERS } from './members.ts';
import { HEADERS, nonced, page } from './pages.ts';
import { PROMPTS } from './prompts.ts';
import { checkOf } from './inputs.ts';
import type { Check } from './inputs.ts';
import { HttpError, tellRefusal, unknownRoute } from './refusals.ts';
import { REPLYING } from './replying.ts';
import type { Http, Route } from './route.ts';
import { administratorsOnly, membersOnly, operatorsOnly } from './session.ts';
import { SETTINGS } from './settings.ts';
import { SOFTWARE, softwareOnly } from './software.ts';
import { readSpecification } from '../specification.ts';
import type { Specification, Specified } from '../specification.ts';

const PUBLIC_DIR = fileURLToPath(new URL('../../../public', import.meta.url));
export const ROUTES: Route[] = [...ACCESS, ...SETTINGS, ...MAILBOXES, ...PROMPTS, ...MEMBERS, ...EMAILS, ...REPLYING, ...BOARDS, ...ATTRIBUTES, ...ADMINISTRATION, ...SOFTWARE];

/** A route where it is mounted: its method and path, and the check of what it is given, for an operation of the specification. */
type Mounted = Route & Pick<Specified, 'method' | 'path'> & { check?: Check };

function mounted(route: Route, specification: Specification): Mounted {
  if (!('operation' in route)) return route;
  const specified = specification.operations.get(route.operation);
  if (!specified) throw new Error(`A route serves ${route.operation}, which the specification does not name`);
  return { ...route, method: specified.method, path: specified.path, check: specified.input ? checkOf(specification, specified.input) : undefined };
}

/** Read once, when the server starts: a route of an operation the specification does not name, or of a type it does not declare, keeps it from starting. */
const MOUNTED = ((specification) => ROUTES.map((route) => mounted(route, specification)))(readSpecification());

/** Cross-site forms cannot send JSON: requiring it on writes is our CSRF barrier, with SameSite=Lax. */
const jsonOnly: RequestHandler = (req, res, next) => {
  res.set('cache-control', 'no-store');
  const reads = ['GET', 'HEAD'].includes(req.method);
  next(reads || req.is('application/json') ? undefined : new HttpError(415, 'request.jsonRequired'));
};

/** The interface's files. A company's brand folder takes precedence, file by file: what it lacks falls back to the default brand. */
function serveInterface(app: Express, config: Config): void {
  if (config.brandDir) app.use('/brand', express.static(resolve(config.brandDir)));
  // The two pages are told their nonce; every other file is served as it is.
  app.get(['/', '/index.html'], page(PUBLIC_DIR, 'index.html'));
  app.get('/styleguide.html', page(PUBLIC_DIR, 'styleguide.html'));
  app.use(express.static(PUBLIC_DIR, { index: false }));
}

/** Who a route lets through, before it is handled. */
function guardsOf(route: Route, http: Http): RequestHandler[] {
  if (route.for === 'visitors') return [];
  if (route.for === 'software') return [softwareOnly(http.world.config.softwareToken)];
  const members = membersOnly(http.world);
  if (route.for === 'administrators') return [members, administratorsOnly];
  return route.for === 'operators' ? [members, operatorsOnly] : [members];
}

function serveApi(app: Express, http: Http): void {
  app.use('/api', jsonOnly);
  app.use(express.json({ limit: '1mb' }));
  // The software's calls are answered only where its token is set: elsewhere they are unknown routes.
  const answered = MOUNTED.filter((route) => route.for !== 'software' || http.world.config.softwareToken);
  for (const route of answered) app[route.method](`/api${route.path}`, ...guardsOf(route, http), async (req, res) => route.handle(http, req, res, route.check?.(req) as never));
  app.use('/api', unknownRoute);
}

export interface Dependencies extends Reach {
  sync: Sync;
  /** The server's own outgoing mail; none is configured from the configuration when it is not given. */
  postman?: Postman;
  fetchImpl?: Fetch;
}

export function createApp({ sync, fetchImpl = fetch, postman, ...reach }: Dependencies): Express {
  const app = express();
  app.use(accessLog);
  app.use(nonced);
  app.use(helmet(HEADERS));
  app.set('trust proxy', 1);
  serveInterface(app, reach.config);
  serveApi(app, { world: createWorld(reach, sync, postman ?? createPostman(reach.config)), fetchImpl });
  app.use(tellRefusal);
  return app;
}
