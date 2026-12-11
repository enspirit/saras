import { randomBytes, randomUUID } from 'node:crypto';
// The language model of the stack: a stand-in for the chat-completions API of OpenRouter, as
// saras calls it. It answers deterministically, refuses what OpenRouter would refuse (a request
// that does not ask for providers that keep nothing, a key it does not know, a model with no such
// provider), and keeps what it was sent, so that a suite can read it.
//
//   POST   /api/v1/chat/completions   the answer to a request
//   GET    /api/v1/requests           what it was sent, the oldest first
//   DELETE /api/v1/requests           forget it
//
// On the compose network only, port 8080: nothing reaches it from a laptop, and nothing leaves it.
// The stack without containers (world/local) says another port, and this machine's own address.
import { createServer } from 'node:http';
import type { IncomingMessage, ServerResponse } from 'node:http';
const COMPONENT = 'llm';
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


const PORT = Number(process.env.LLM_PORT ?? 8080);
const HOST = process.env.LLM_HOST ?? '0.0.0.0';

/** The key the organisations of the test stack hold: a test value, which opens nothing else. */
const KEY = 'Bearer test-only-llm-key';

/** The privacy clauses saras sends with every request (src/tooling/llm/openrouter.ts). */
const PRIVACY = { zdr: true, data_collection: 'deny' };

/** A model no provider of which keeps nothing: OpenRouter refuses it, whatever the clauses. */
const MODEL_WITHOUT_ZDR = 'nozdr/model';

const NO_PROVIDER = { status: 404, json: { error: { code: 404, message: 'No endpoints found matching your data policy.' } } };

interface Body {
  model: string;
  provider?: Partial<typeof PRIVACY>;
  messages: { content: string }[];
}

interface Recorded {
  at: string;
  authorized: boolean;
  body: Body;
}

const recorded: Recorded[] = [];

const send = (res: ServerResponse, status: number, json: unknown): void => void res.writeHead(status, { 'content-type': 'application/json' }).end(JSON.stringify(json));

/** The answer a model gives: a proposal that names the subject of the email, so that a suite can tell which email it was written for. */
function answerTo(body: Body): string {
  const subject = body.messages.map((m) => m.content.match(/^Subject: (.*)$/m)?.[1]).find(Boolean) ?? '';
  return `<p>Test proposal for: ${subject}</p>`;
}

/** What OpenRouter answers to a request: refused without the privacy clauses, or for a model with no such provider. */
function complete(body: Body): { status: number; json: unknown } {
  if (body.model === MODEL_WITHOUT_ZDR) return NO_PROVIDER;
  if (body.provider?.zdr !== PRIVACY.zdr || body.provider?.data_collection !== PRIVACY.data_collection) return NO_PROVIDER;
  const content = answerTo(body);
  return { status: 200, json: { model: body.model, provider: 'stand-in', choices: [{ message: { role: 'assistant', content } }] } };
}

async function chat(req: IncomingMessage, res: ServerResponse): Promise<void> {
  const raw = await new Promise<string>((resolve) => {
    let data = '';
    req.on('data', (chunk) => (data += chunk));
    req.on('end', () => resolve(data));
  });
  const body = JSON.parse(raw || '{}') as Body;
  const authorized = req.headers.authorization === KEY;
  recorded.push({ at: new Date().toISOString(), authorized, body });
  if (!authorized) return send(res, 401, { error: { code: 401, message: 'No auth credentials found' } });
  const { status, json } = complete(body);
  send(res, status, json);
}

const server = createServer((req, res) => {
  logged(req, res);
  if (req.method === 'POST' && req.url === '/api/v1/chat/completions') {
    // A request that is not JSON is refused, and the stand-in keeps running.
    return void chat(req, res).catch(() => send(res, 400, { error: { code: 400, message: 'the body is not JSON' } }));
  }
  if (req.method === 'GET' && req.url === '/api/v1/requests') return send(res, 200, recorded);
  if (req.method === 'DELETE' && req.url === '/api/v1/requests') {
    recorded.length = 0;
    return void res.writeHead(204).end();
  }
  send(res, 404, { error: { code: 404, message: 'not found' } });
});

server.listen(PORT, HOST, () => say('server.listening', { port: PORT }, 'info'));
