// The HTTP server: the interface's files, and under /api one route per operation or observation.
import { FILES_AT_MOST } from '../../../shared/file-to-send.ts';
import express from 'express';
import type { Express, RequestHandler } from 'express';
import helmet from 'helmet';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { World } from '../../domain/world.ts';
import type { Config } from '../config.ts';
import type { Fetch } from '../fetch.ts';
import { ACCESS } from './access.ts';
import { accessLog } from './access-log.ts';
import { ADMINISTRATION } from './administration.ts';
import { ATTRIBUTES } from './attributes.ts';
import { BOARDS } from './boards.ts';
import { RULES } from './rules.ts';
import { EMAILS } from './emails.ts';
import { MAILBOXES } from './mailboxes.ts';
import { MEMBERS } from './members.ts';
import { brandSaid, manifestOf } from './manifest.ts';
import { HEADERS } from './pages.ts';
import { PROMPTS } from './prompts.ts';
import { checkOf } from './inputs.ts';
import type { Check } from './inputs.ts';
import { HttpError, tellRefusal, unknownRoute } from './refusals.ts';
import { AGENTS, agentsOnly } from './agents.ts';
import { BOARD_KEYS } from './board-keys.ts';
import { COMPOSING } from './composing.ts';
import { REPLYING } from './replying.ts';
import type { Http, Route } from './route.ts';
import { administratorsOnly, membersOnly, operatorsOnly } from './session.ts';
import { SETTINGS } from './settings.ts';
import { SOFTWARE, softwareOnly } from './software.ts';
import { THREADS } from './threads.ts';
import { readSpecification } from '../specification.ts';
import type { Specification, Specified } from '../specification.ts';

const PUBLIC_DIR = fileURLToPath(new URL('../../../public', import.meta.url));
export const ROUTES: Route[] = [...ACCESS, ...SETTINGS, ...MAILBOXES, ...PROMPTS, ...MEMBERS, ...EMAILS, ...THREADS, ...REPLYING, ...COMPOSING, ...BOARDS, ...RULES, ...ATTRIBUTES, ...ADMINISTRATION, ...BOARD_KEYS, ...AGENTS, ...SOFTWARE];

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

/** The largest body of a request that gives a file: the files of a message, in base64, and the little that names one. */
const FILE_BODY_AT_MOST = Math.ceil((FILES_AT_MOST * 4) / 3) + 4096;

/** Cross-site forms cannot send JSON: requiring it on writes is our CSRF barrier, with SameSite=Lax. */
const jsonOnly: RequestHandler = (req, res, next) => {
  res.set('cache-control', 'no-store');
  const reads = ['GET', 'HEAD'].includes(req.method);
  next(reads || req.is('application/json') ? undefined : new HttpError(415, 'request.jsonRequired'));
};

/** The interface's files. A company's brand folder takes precedence, file by file: what it lacks falls back to the default brand. */
function serveInterface(app: Express, config: Config): void {
  const brands = [...(config.brandDir ? [resolve(config.brandDir)] : []), resolve(PUBLIC_DIR, 'brand')];
  // What installs the interface on a device, and what keeps it there (decision 0101): each is asked for again at every visit.
  app.get('/manifest.webmanifest', (_req, res) => void res.type('application/manifest+json').set('cache-control', 'no-cache').json(manifestOf(brandSaid(brands))));
  app.get('/sw.js', (_req, res) => void res.set('cache-control', 'no-cache').sendFile(resolve(PUBLIC_DIR, 'js/worker.js')));
  // The command-line tool an AI agent runs with the key it was given (cli/saras.ts).
  app.get('/agent/saras.mjs', (_req, res) => void res.type('text/javascript').set('cache-control', 'no-cache').sendFile(resolve(PUBLIC_DIR, 'js/agent.mjs')));
  if (config.brandDir) app.use('/brand', express.static(resolve(config.brandDir)));
  app.use(express.static(PUBLIC_DIR));
}

/** Who a route lets through, before it is handled. */
function guardsOf(route: Route, http: Http): RequestHandler[] {
  if (route.for === 'visitors') return [];
  if (route.for === 'software') return [softwareOnly(http.world.config.softwareToken)];
  if (route.for === 'agents') return [agentsOnly(http.world)];
  const members = membersOnly(http.world);
  if (route.for === 'administrators') return [members, administratorsOnly];
  return route.for === 'operators' ? [members, operatorsOnly] : [members];
}

function serveApi(app: Express, http: Http): void {
  app.use('/api', jsonOnly);
  // A file is given in base64, in JSON as everything is: the two routes that take one read a body as large as the files of a message, encoded.
  // Who asks is checked first: a body of that size is read for a member only.
  app.use(/^\/api\/(emails\/\d+|new-email)\/attach-file$/, membersOnly(http.world), express.json({ limit: FILE_BODY_AT_MOST }));
  app.use(express.json({ limit: '1mb' }));
  // The software's calls are answered only where its token is set: elsewhere they are unknown routes.
  const answered = MOUNTED.filter((route) => route.for !== 'software' || http.world.config.softwareToken);
  for (const route of answered) app[route.method](`/api${route.path}`, ...guardsOf(route, http), async (req, res) => route.handle(http, req, res, route.check?.(req) as never));
  app.use('/api', unknownRoute);
}

/** The application, in the world its operations act in: the one the clock of the same server runs its jobs in. */
export function createApp(world: World, fetchImpl: Fetch = fetch): Express {
  const app = express();
  app.use(accessLog);
  app.use(helmet(HEADERS));
  app.set('trust proxy', 1);
  serveInterface(app, world.config);
  serveApi(app, { world, fetchImpl });
  app.use(tellRefusal);
  return app;
}
