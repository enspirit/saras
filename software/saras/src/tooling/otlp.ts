// The spans of the server, sent to a tracer over OTLP/HTTP as OpenTelemetry writes them (decision 0062): Jaeger, Tempo,
// any collector that takes OTLP. Nothing is sent without an endpoint (OTLP_ENDPOINT, empty by default); what is sent is
// what the log already names of a span: its ids, its name, its times and its outcome, and no field beyond the allowed list.
import { errorKind } from './errors.ts';
import { log } from './log.ts';
import type { Fetch } from './fetch.ts';

/** A span that ended: what a tracer needs of it. Times are in milliseconds since the epoch. */
export interface Ended {
  name: string;
  trace: string;
  span: string;
  parent?: string;
  start: number;
  end: number;
  attributes: Record<string, string | number | boolean>;
  failed: boolean;
}

/** The fields a span may carry out of the server: those the log names, and no other (the log's own list, decision 0012). */
const SENT = ['operation', 'job', 'service', 'call', 'outcome', 'refusal', 'code', 'trigger', 'every', 'asked', 'probe', 'req', 'run', 'mailbox', 'member', 'organization', 'thread', 'email', 'folder', 'method', 'route', 'status', 'kind', 'verb', 'op', 'tables', 'columns', 'rows'];

/** The attributes of a span, from the fields it was given: only what is named in SENT, and only the simple values. */
export const attributesOf = (fields: Record<string, unknown>): Record<string, string | number | boolean> =>
  Object.fromEntries(Object.entries(fields).filter(([name, value]) => SENT.includes(name) && ['string', 'number', 'boolean'].includes(typeof value)) as [string, string | number | boolean][]);

const attribute = (key: string, value: string | number | boolean) => ({ key, value: typeof value === 'number' ? { intValue: String(value) } : typeof value === 'boolean' ? { boolValue: value } : { stringValue: value } });

/** A time in nanoseconds, as OTLP/JSON writes it: a string, as a 64-bit integer may not fit a number. */
const nanoseconds = (ms: number): string => String(BigInt(Math.round(ms)) * BigInt(1_000_000));

/** The OTLP/HTTP JSON body of a batch of spans. Status 2 is an error, 1 is ok: a refusal is an answer, not an error. */
export function otlpBody(spans: Ended[], service = 'saras'): unknown {
  const encoded = spans.map((span) => ({
    traceId: span.trace,
    spanId: span.span,
    ...(span.parent ? { parentSpanId: span.parent } : {}),
    name: span.name,
    kind: 1,
    startTimeUnixNano: nanoseconds(span.start),
    endTimeUnixNano: nanoseconds(span.end),
    attributes: Object.entries(span.attributes).map(([key, value]) => attribute(key, value)),
    status: { code: span.failed ? 2 : 1 },
  }));
  return { resourceSpans: [{ resource: { attributes: [attribute('service.name', service)] }, scopeSpans: [{ scope: { name: 'saras' }, spans: encoded }] }] };
}

/**
 * A sink that holds the spans that end and sends them every `every` milliseconds, or as soon as a batch is full. A collector that
 * is not there loses the spans: the log has them all, and the server never waits for a tracer.
 */
export function traceSink(endpoint: string, fetchImpl: Fetch = fetch, every = 2_000): (span: Ended) => void {
  const queued: Ended[] = [];
  const url = new URL('/v1/traces', endpoint);
  const send = async (): Promise<void> => {
    if (queued.length === 0) return;
    const batch = queued.splice(0, queued.length);
    try {
      const res = await fetchImpl(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(otlpBody(batch)) });
      if (!res.ok) log.warn('trace.refused', { status: res.status, spans: batch.length });
    } catch (e) {
      log.warn('trace.failed', { spans: batch.length, ...errorKind(e) });
    }
  };
  setInterval(() => void send(), every).unref();
  return (span) => {
    queued.push(span);
    if (queued.length >= 200) void send();
  };
}
