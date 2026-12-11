// The traces of the stack, from Jaeger, and the filters every tool here applies to them (decision 0062): what is left out of a trace,
// by what started it. Shared by sequence.ts (the chart) and traces.ts (the JSON), so that both show the same exchanges.
//
// `drop` names what is left out: `probe` (the health check), `job` (the clock's jobs), `state` (the statements of the database),
// `accidental` (the statements on the server's own bookkeeping: its clock, its migrations, how a host names what it holds) and
// `service:<name>` (a component, as its service is named: `service:llm`, `service:mail-host:google`).

export const BASE = process.env.JAEGER_URL ?? 'http://localhost:7260';

export interface Tag { key: string; value: unknown }
export interface Span { spanID: string; operationName: string; startTime: number; duration: number; processID: string; tags: Tag[]; references: { refType: string; spanID: string }[] }
export interface Trace { traceID: string; spans: Span[]; processes: Record<string, { serviceName: string }> }

export const tagsOf = (span: Span): Record<string, unknown> => Object.fromEntries(span.tags.map((tag) => [tag.key, tag.value]));
export const parentOf = (span: Span): string | undefined => span.references.find((ref) => ref.refType === 'CHILD_OF')?.spanID;
export const serviceOf = (trace: Trace, span: Span): string => trace.processes[span.processID]?.serviceName ?? '';

/** The request or the job a span runs in: the root of its tree. */
export function rootOf(trace: Trace, span: Span): Span {
  const parent = trace.spans.find((other) => other.spanID === parentOf(span));
  return parent ? rootOf(trace, parent) : span;
}

/** The spans that are left in a trace: not those of a request or a job that is dropped, nor a dropped component or statement. */
export function keptSpans(trace: Trace, drop: Set<string>): Span[] {
  const droppedRoot = (root: Span): boolean =>
    (root.operationName === 'api' && Boolean(tagsOf(root).probe) && drop.has('probe')) || (root.operationName === 'job' && drop.has('job'));
  return trace.spans.filter((span) => {
    if (droppedRoot(rootOf(trace, span))) return false;
    if (span.operationName === 'state' && (drop.has('state') || (drop.has('accidental') && tagsOf(span).kind === 'accidental'))) return false;
    const component = String(tagsOf(span).service ?? '');
    return !(span.operationName === 'service' && drop.has(`service:${component}`));
  });
}

/** The names the drops are given as: `--drop probe,job`. */
export const dropOf = (text = 'probe'): Set<string> => new Set(text.split(',').filter(Boolean));

export async function fetchJson<T>(path: string): Promise<T> {
  const res = await fetch(`${BASE}${path}`);
  if (!res.ok) throw new Error(`Jaeger answers ${res.status} to ${path}`);
  return (await res.json()) as T;
}

/** The traces of saras that started since an instant (epoch milliseconds). */
export async function tracesSince(since: number, limit = 500): Promise<Trace[]> {
  return (await fetchJson<{ data: Trace[] }>(`/api/traces?service=saras&start=${since * 1_000}&limit=${limit}`)).data;
}

export async function traceById(id: string): Promise<Trace | undefined> {
  return (await fetchJson<{ data: Trace[] }>(`/api/traces/${id}`)).data[0];
}

/** An offset (`10m`, `2h`, `30s`) or an instant, as the epoch in milliseconds. */
export function instantOf(text: string, now = Date.now()): number {
  const offset = /^(\d+)([smh])$/.exec(text);
  if (offset) return now - Number(offset[1]) * { s: 1_000, m: 60_000, h: 3_600_000 }[offset[2] as 's' | 'm' | 'h'];
  const at = Date.parse(text);
  if (Number.isNaN(at)) throw new Error(`--since is an offset (10m, 2h) or an instant (2026-12-11T13:00Z): ${text}`);
  return at;
}
