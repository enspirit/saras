import { randomBytes, randomUUID } from 'node:crypto';
// A mail host of the stack: a stand-in for Google, where a member signs in to connect a Gmail
// mailbox, as saras calls it. It answers what the server asks of Google, deterministically, under
// the name of each host of Google (saras reaches `https://<host>/<path>` at `/<host>/<path>`
// here: software/saras/src/tooling/mail/hosts.ts):
//
//   POST /oauth2.googleapis.com/token                        a code, or a lasting access, exchanged
//   GET  /gmail.googleapis.com/gmail/v1/users/me/profile     whose mailbox an access is to
//   GET  /gmail.googleapis.com/gmail/v1/users/me/labels      its folders: an inbox
//   GET  /gmail.googleapis.com/gmail/v1/users/me/messages    its mail: none
//
// A code says what the member did at the host, which no stack shows: `granted-to:<address>`
// when they signed in to that mailbox and granted everything, `partly-granted-to:<address>` when
// they unticked what lets a reply be filed, `unchanged-granted-to:<address>` when they unticked
// only what lets saras change the mailbox, for its mailbox rules. Any other code is one Google does not know.
//
// On 127.0.0.1 only, port 1190: it runs in the network of the saras container, as the mailbox
// of the stack does, since saras takes a stand-in on its own machine only.
import { createServer } from 'node:http';
import type { IncomingMessage, ServerResponse } from 'node:http';
const COMPONENT = 'mailhost';
/** One line of the stand-in's own log, as the server's: an event name and what it is about, never what was asked (decision 0062). */
const say = (msg: string, fields: Record<string, unknown> = {}, level = 'debug'): void => void process.stdout.write(`${JSON.stringify({ time: new Date().toISOString(), level, msg, component: COMPONENT, ...fields })}\n`);

/** The trace a caller's call belongs to, from its W3C `traceparent` header: the trace and the span the call was made in. */
const callerOf = (req: { headers: Record<string, string | string[] | undefined> }): { trace?: string; parent?: string } => {
  const match = /^00-([0-9a-f]{32})-([0-9a-f]{16})-[0-9a-f]{2}$/.exec(String(req.headers.traceparent ?? ''));
  return match ? { trace: match[1], parent: match[2] } : {};
};

/** The spans of this stand-in, sent to the tracer named by OTLP_ENDPOINT when there is one (decision 0062). Best effort: a tracer that
 * is not there loses them, and no answer waits for it. */
const TRACER = process.env.OTLP_ENDPOINT ?? '';
const spans: unknown[] = [];
const sendSpans = (): void => {
  if (!TRACER || spans.length === 0) return;
  const batch = spans.splice(0, spans.length);
  void fetch(`${TRACER}/v1/traces`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ resourceSpans: [{ resource: { attributes: [{ key: 'service.name', value: { stringValue: COMPONENT } }] }, scopeSpans: [{ scope: { name: COMPONENT }, spans: batch }] }] }) }).catch(() => {});
};
setInterval(sendSpans, 2000).unref();

/** One answer, as a span of its trace: nested in the call that made it, and timed from its arrival to its answer. */
const exported = (span: { trace: string; span: string; parent?: string; start: number; end: number; attributes: Record<string, string | number> }): void => {
  const attributes = Object.entries(span.attributes).map(([key, value]) => ({ key, value: typeof value === 'number' ? { intValue: String(value) } : { stringValue: value } }));
  spans.push({ traceId: span.trace, spanId: span.span, ...(span.parent ? { parentSpanId: span.parent } : {}), name: 'api', kind: 2, startTimeUnixNano: String(span.start * 1_000_000), endTimeUnixNano: String(span.end * 1_000_000), attributes, status: { code: span.attributes.status && Number(span.attributes.status) >= 500 ? 2 : 1 } });
};

/** The pair an answer is logged by, at debug: `api.started` when a request is received, `api.ended` when it is answered. Its span is its own,
 * nested in the caller's, and exported to the tracer (decision 0062). */
const logged = (req: { method?: string; url?: string; headers: Record<string, string | string[] | undefined> }, res: { once(event: 'finish', fn: () => void): unknown; statusCode: number }, extra: Record<string, unknown> = {}): void => {
  const started = Date.now();
  const id = randomUUID();
  const span = randomBytes(8).toString('hex');
  const caller = callerOf(req);
  const trace = caller.trace ?? randomBytes(16).toString('hex');
  const route = (req.url ?? '/').split('?')[0];
  say('api.started', { req: id, trace, span, parent: caller.parent, method: req.method, route, ...extra });
  res.once('finish', () => {
    const status = res.statusCode;
    const outcome = status < 400 ? 'ok' : status < 500 ? 'refused' : 'failed';
    say('api.ended', { req: id, trace, span, parent: caller.parent, method: req.method, route, status, outcome, ms: Date.now() - started, ...extra });
    exported({ trace, span, parent: caller.parent, start: started, end: Date.now(), attributes: { method: req.method ?? '', route, status, outcome } });
  });
};


const HOST = '127.0.0.1';
const PORT = Number(process.env.MAILHOST_PORT ?? 1190);

/** The application of saras this host knows: test values of the stacks' env files, which open nothing else. */
const APPLICATION = { client_id: 'test-only-google-client-id', client_secret: 'test-only-google-client-secret' };

/** What saras asks for (src/tooling/mail/oauth.ts): reading the mailbox, and filing or sending a reply. */
const READING = 'https://www.googleapis.com/auth/gmail.readonly';
const REPLYING = 'https://www.googleapis.com/auth/gmail.compose';
/** And changing the mailbox, for its mailbox rules (decision 0098). */
const CHANGING = 'https://www.googleapis.com/auth/gmail.modify';

type Answer = { status: number; json: unknown };

const NOT_GRANTED: Answer = { status: 400, json: { error: 'invalid_grant', error_description: 'Bad Request' } };
const NOT_SIGNED_IN: Answer = { status: 401, json: { error: { code: 401, message: 'Invalid Credentials' } } };
const NOT_FOUND: Answer = { status: 404, json: { error: { code: 404, message: 'Not Found' } } };

const granted = (address: string, scope: string): Answer => ({
  status: 200,
  json: { access_token: `access-to:${address}`, refresh_token: `lasting-access-to:${address}`, expires_in: 3600, scope, token_type: 'Bearer' },
});

/** What Google answers to a code, or to a lasting access to renew: an access, or that it grants nothing. */
function exchanged(asked: URLSearchParams): Answer {
  if (asked.get('client_id') !== APPLICATION.client_id || asked.get('client_secret') !== APPLICATION.client_secret) {
    return { status: 401, json: { error: 'invalid_client', error_description: 'The OAuth client was not found.' } };
  }
  const given = asked.get('grant_type') === 'refresh_token' ? asked.get('refresh_token') : asked.get('code');
  const [what, address] = (given ?? '').split(/:(.*)/);
  if (!address) return NOT_GRANTED;
  if (what === 'granted-to' || what === 'lasting-access-to') return granted(address, `${READING} ${REPLYING} ${CHANGING}`);
  if (what === 'partly-granted-to') return granted(address, READING);
  if (what === 'unchanged-granted-to') return granted(address, `${READING} ${REPLYING}`);
  return NOT_GRANTED;
}

/** The mailbox an access is to: none without an access this host gave. */
const mailboxOf = (req: IncomingMessage): string | null => /^Bearer access-to:(.+)$/.exec(req.headers.authorization ?? '')?.[1] ?? null;

/** What Gmail answers of a mailbox: whose it is, an inbox, and no mail. */
function mailbox(req: IncomingMessage, what: string): Answer {
  const address = mailboxOf(req);
  if (!address) return NOT_SIGNED_IN;
  if (what === 'profile') return { status: 200, json: { emailAddress: address, messagesTotal: 0, threadsTotal: 0 } };
  if (what === 'labels') return { status: 200, json: { labels: [{ id: 'INBOX', name: 'INBOX', type: 'system' }, { id: 'SENT', name: 'SENT', type: 'system' }] } };
  if (what === 'messages') return { status: 200, json: { resultSizeEstimate: 0 } };
  return NOT_FOUND;
}

const body = (req: IncomingMessage): Promise<string> =>
  new Promise((resolve) => {
    let data = '';
    req.on('data', (chunk) => (data += chunk));
    req.on('end', () => resolve(data));
  });

async function answerTo(req: IncomingMessage): Promise<Answer> {
  const { pathname } = new URL(req.url ?? '/', `http://${HOST}`);
  if (req.method === 'POST' && pathname === '/oauth2.googleapis.com/token') return exchanged(new URLSearchParams(await body(req)));
  const ofMailbox = /^\/gmail\.googleapis\.com\/gmail\/v1\/users\/me\/(\w+)$/.exec(pathname)?.[1];
  if (req.method === 'GET' && ofMailbox) return mailbox(req, ofMailbox);
  return NOT_FOUND;
}

const send = (res: ServerResponse, { status, json }: Answer): void => void res.writeHead(status, { 'content-type': 'application/json' }).end(JSON.stringify(json));

createServer((req, res) => {
  logged(req, res);
  void answerTo(req).then((answer) => send(res, answer), () => send(res, NOT_FOUND));
}).listen(PORT, HOST, () => say('server.listening', { port: PORT }, 'info'));
