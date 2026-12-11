// The events of the server: each thing it does is a pair, `<thing>.started` and `<thing>.ended`,
// with the same fields, the outcome (ok, refused, failed) and the milliseconds it took. Whatever
// is logged while it runs carries its fields too (log.ts), so a line of a database access says
// which operation, which job and which request it belongs to. See doc/decisions/0062.
import { randomBytes } from 'node:crypto';
import { errorKind } from './errors.ts';
import { about, current, log } from './log.ts';
import type { Fields, Level } from './log.ts';
import { attributesOf } from './otlp.ts';
import type { Ended } from './otlp.ts';

/** The identifiers of a span: its trace, its own span, and the span it is nested in, if any. */
export interface SpanIds {
  trace: string;
  span: string;
  parent?: string;
}

/** A random identifier, in hexadecimal: 16 bytes for a trace, 8 for a span, as W3C Trace Context writes them. */
const idOf = (bytes: number): string => randomBytes(bytes).toString('hex');

/**
 * The identifiers of a new span, as a trace tree needs them: the trace it is in (a new one at the root), its own span, and the span
 * it is nested in. Any tracer reads them (OpenTelemetry, Jaeger, Zipkin): see doc/decisions/0062.
 */
export function spanIds(): SpanIds {
  const here = current();
  return { trace: typeof here.trace === 'string' ? here.trace : idOf(16), span: idOf(8), parent: typeof here.span === 'string' ? here.span : undefined };
}

/** Where the spans that end are sent, when a tracer is set (OTLP_ENDPOINT); nowhere by default. */
let sink: ((span: Ended) => void) | null = null;
export const setSpanSink = (next: ((span: Ended) => void) | null): void => {
  sink = next;
};

/** Sends a span that ended to the tracer, with the fields the log names of it. */
export function exportSpan(name: string, ids: SpanIds, fields: Fields, started: number, failed: boolean): void {
  sink?.({ name, ...ids, start: started, end: Date.now(), attributes: attributesOf(fields), failed });
}

export type Outcome = 'ok' | 'refused' | 'failed';

/** What a thrown value says of its outcome: a refusal of an operation names its code and kind; anything else, its kind of failure only. */
function outcomeOf(e: unknown): Fields {
  const refusal = e as { kind?: unknown; problem?: { code?: unknown } } | null;
  if (refusal && typeof refusal === 'object' && typeof refusal.kind === 'string' && typeof refusal.problem?.code === 'string') {
    return { outcome: 'refused' satisfies Outcome, refusal: refusal.kind, code: refusal.problem.code };
  }
  return { outcome: 'failed' satisfies Outcome, ...errorKind(e) };
}

/**
 * Runs `fn` as one thing the server does: `<name>.started` is logged, `fn` runs with `fields` on every line it logs, then
 * `<name>.ended` with the outcome and the time. What `fn` throws is thrown on, and says its outcome in the `ended` line, at
 * `failure`'s level when it failed.
 */
export async function span<T>(name: string, fields: Fields, fn: () => Promise<T>, ended: Level = 'debug', failure: Level = 'warn'): Promise<T> {
  const started = Date.now();
  const ids = spanIds();
  return about({ ...ids, ...fields }, async () => {
    log.trace(`${name}.started`);
    try {
      const result = await fn();
      log[ended](`${name}.ended`, { outcome: 'ok', ms: Date.now() - started });
      exportSpan(name, ids, { ...fields, outcome: 'ok' }, started, false);
      return result;
    } catch (e) {
      const outcome = outcomeOf(e);
      // A refusal is an answer, at the level of the span; a failure is for whoever reads a warning.
      log[outcome.outcome === 'refused' ? ended : failure](`${name}.ended`, { ...outcome, ms: Date.now() - started });
      exportSpan(name, ids, { ...fields, ...outcome }, started, outcome.outcome === 'failed');
      throw e;
    }
  });
}

/** An object whose functions are each a service call: `service` is the world component asked, `call` what it was asked. */
export function services<T extends object>(service: string, target: T): T {
  return Object.fromEntries(
    Object.entries(target).map(([call, held]) => [
      call,
      typeof held === 'function' ? (...args: unknown[]) => span('service', { service, call }, () => Promise.resolve((held as (...a: unknown[]) => unknown).apply(target, args)), 'trace') : held,
    ]),
  ) as T;
}
