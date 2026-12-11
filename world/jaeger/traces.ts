// The traces of the stack as JSON, with the filters of the chart (query.ts): what is left out by its root, and which attributes
// (tags) of each span are kept, so that a reviewer reads what matters and nothing else.
//
//   node world/jaeger/traces.ts --since 10m --drop probe,job                  the traces since ten minutes, as JSON
//   node world/jaeger/traces.ts --since 1h --only operation,outcome,ms        keep only these tags of each span
//   node world/jaeger/traces.ts --since 1h --without internal.span.format    remove these tags (the default removes the OpenTelemetry ones)
//   node world/jaeger/traces.ts <traceId>                                      one trace
import { dropOf, instantOf, keptSpans, parentOf, serviceOf, tagsOf, tracesSince, traceById } from './query.ts';
import type { Trace } from './query.ts';

/** The tags a span keeps: all of them, `--only` the ones named, and never those `--without` names. */
const keepTag = (only: Set<string> | undefined, without: Set<string>) => (key: string): boolean => (!only || only.has(key)) && !without.has(key);

/** The traces, as JSON: each with the spans left by the filters, their parent, their component and their kept tags. */
export function jsonOf(traces: Trace[], drop = dropOf(), only?: Set<string>, without = new Set(['internal.span.format', 'otel.scope.name', 'span.kind', 'otel.status_code'])) {
  const keep = keepTag(only, without);
  return traces.map((trace) => ({
    traceID: trace.traceID,
    spans: keptSpans(trace, drop).map((span) => ({
      spanID: span.spanID,
      parentSpanID: parentOf(span) ?? null,
      operationName: span.operationName,
      component: serviceOf(trace, span),
      startTime: span.startTime,
      duration: span.duration,
      tags: Object.fromEntries(Object.entries(tagsOf(span)).filter(([key]) => keep(key))),
    })),
  }));
}

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const option = (name: string): string | undefined => {
    const at = args.indexOf(name);
    return at >= 0 ? args[at + 1] : undefined;
  };
  const drop = dropOf(option('--drop'));
  const only = option('--only') ? new Set(option('--only')!.split(',')) : undefined;
  const without = new Set((option('--without') ?? 'internal.span.format,otel.scope.name,span.kind,otel.status_code').split(',').filter(Boolean));
  const since = option('--since');
  const traceId = args.find((arg) => /^[0-9a-f]{16,32}$/.test(arg));
  let traces: Trace[];
  if (since) traces = await tracesSince(instantOf(since));
  else if (traceId) traces = [(await traceById(traceId))!].filter(Boolean);
  else throw new Error('give --since <offset or instant>, or a trace id');
  console.log(JSON.stringify(jsonOf(traces, drop, only, without), null, 2));
}

if (import.meta.url === `file://${process.argv[1]}`) void main();
