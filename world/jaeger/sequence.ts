// A message sequence chart of what happened since an instant, from Jaeger (decision 0062): every exchange among the components,
// in the order it happened, across all the traces of that time. Jaeger draws one trace as a tree; this draws the interactions of
// many, as a Mermaid `sequenceDiagram` that any markdown preview shows.
//
//   node world/jaeger/sequence.ts --since 10m                  the exchanges of the last ten minutes
//   node world/jaeger/sequence.ts --since 2026-12-11T13:00Z    the exchanges since that instant
//   node world/jaeger/sequence.ts --since 1h --drop probe,job  without the health check, nor the clock's jobs
//   node world/jaeger/sequence.ts <traceId>                    one trace
//   node world/jaeger/sequence.ts --recent                     the latest traces, to pick one
//
// `--drop` names what is left out: `probe` (the health check, which is asked every few seconds), `job` (the clock's jobs), and
// `service:<name>` for a component. It defaults to `probe`. JAEGER_URL says where the interface answers (the development stack's).
const BASE = process.env.JAEGER_URL ?? 'http://localhost:7260';

interface Tag { key: string; value: unknown }
interface Span { spanID: string; operationName: string; startTime: number; duration: number; processID: string; tags: Tag[]; references: { refType: string; spanID: string }[] }
interface Trace { traceID: string; spans: Span[]; processes: Record<string, { serviceName: string }> }

const tagsOf = (span: Span): Record<string, unknown> => Object.fromEntries(span.tags.map((tag) => [tag.key, tag.value]));
const parentOf = (span: Span): string | undefined => span.references.find((ref) => ref.refType === 'CHILD_OF')?.spanID;

/** A component of the stack, as the chart names it: its participant, and its label. */
const componentOf = (service: string): { id: string; label: string } => {
  const named: Record<string, string> = { llm: 'LLM', 'mail-host:google': 'Google', 'mail-host:microsoft': 'Microsoft', 'mail-host:imap': 'IMAP' };
  const label = named[service] ?? service;
  return { id: label.replace(/[^A-Za-z0-9]/g, ''), label };
};

interface Event { at: number; text: string; participants: Map<string, string> }

/** The events a trace has, each at the time it happened: a request, a job, an operation, a call to a component and its answer. */
function eventsOf(trace: Trace, drop: Set<string>): Event[] {
  const service = (span: Span): string => trace.processes[span.processID]?.serviceName ?? '';
  const answerOf = (span: Span): string => {
    const child = trace.spans.find((other) => parentOf(other) === span.spanID && service(other) !== 'saras');
    const tags = child ? tagsOf(child) : tagsOf(span);
    return String(tags.status ?? tags.outcome ?? 'ok');
  };
  const byId = new Map(trace.spans.map((span) => [span.spanID, span]));
  // The request or the job a span runs in: what a drop removes with all that it did.
  const rootOf = (span: Span): Span => {
    const parent = parentOf(span);
    return parent && byId.has(parent) ? rootOf(byId.get(parent)!) : span;
  };
  const dropped = (root: Span): boolean => (root.operationName === 'api' && Boolean(tagsOf(root).probe) && drop.has('probe')) || (root.operationName === 'job' && drop.has('job'));
  const events: Event[] = [];
  for (const span of trace.spans) {
    const tags = tagsOf(span);
    const start = span.startTime;
    const end = span.startTime + span.duration;
    const participants = new Map<string, string>([['saras', 'saras']]);
    if (service(span) !== 'saras' || dropped(rootOf(span))) continue;
    if (span.operationName === 'api') {
      participants.set('Member', 'Member');
      events.push({ at: start, text: `Member->>saras: ${tags.method ?? ''} ${tags.route ?? ''}`, participants }, { at: end, text: `saras-->>Member: ${tags.status ?? tags.outcome ?? ''}`, participants });
    } else if (span.operationName === 'job') {
      participants.set('Clock', 'Clock');
      events.push({ at: start, text: `Clock->>saras: job ${tags.job ?? ''}`, participants }, { at: end, text: `saras-->>Clock: ${tags.outcome ?? ''}`, participants });
    } else if (span.operationName === 'operation') {
      events.push({ at: start, text: `Note over saras: ${tags.operation ?? ''} (${tags.trigger ?? ''})`, participants });
    } else if (span.operationName === 'service') {
      const { id, label } = componentOf(String(tags.service ?? ''));
      if (drop.has(`service:${id}`) || drop.has(`service:${String(tags.service ?? '')}`)) continue;
      participants.set(id, label);
      events.push({ at: start, text: `saras->>${id}: ${tags.call ?? ''}`, participants }, { at: end, text: `${id}-->>saras: ${answerOf(span)}`, participants });
    }
  }
  return events;
}

/** The chart of many traces: their events merged in time, each participant declared once. */
export function chartOf(traces: Trace[], drop = new Set(['probe'])): string {
  const events = traces.flatMap((trace) => eventsOf(trace, drop)).sort((a, b) => a.at - b.at);
  const participants = new Map<string, string>([['saras', 'saras']]);
  for (const event of events) for (const [id, label] of event.participants) participants.set(id, label);
  const declared = [...participants].map(([id, label]) => `  participant ${id} as ${label}`);
  return ['sequenceDiagram', ...declared, ...events.map((event) => `  ${event.text.replace(/[;#]/g, ',')}`)].join('\n');
}

/** An offset (`10m`, `2h`, `30s`) or an instant, as the epoch in milliseconds. */
export function instantOf(text: string, now = Date.now()): number {
  const offset = /^(\d+)([smh])$/.exec(text);
  if (offset) return now - Number(offset[1]) * { s: 1_000, m: 60_000, h: 3_600_000 }[offset[2] as 's' | 'm' | 'h'];
  const at = Date.parse(text);
  if (Number.isNaN(at)) throw new Error(`--since is an offset (10m, 2h) or an instant (2026-12-11T13:00Z): ${text}`);
  return at;
}

async function fetchJson<T>(path: string): Promise<T> {
  const res = await fetch(`${BASE}${path}`);
  if (!res.ok) throw new Error(`Jaeger answers ${res.status} to ${path}`);
  return (await res.json()) as T;
}

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const option = (name: string): string | undefined => {
    const at = args.indexOf(name);
    return at >= 0 ? args[at + 1] : undefined;
  };
  const drop = new Set((option('--drop') ?? 'probe').split(',').filter(Boolean));
  if (args.includes('--recent')) {
    const { data } = await fetchJson<{ data: Trace[] }>('/api/traces?service=saras&limit=20');
    for (const trace of data) {
      const root = trace.spans.find((span) => !parentOf(span));
      console.log(`${trace.traceID}  ${root?.operationName ?? '?'} ${JSON.stringify(root ? tagsOf(root) : {})}  ${trace.spans.length} spans`);
    }
    return;
  }
  const since = option('--since');
  if (since) {
    const start = instantOf(since) * 1_000;
    const limit = option('--limit') ?? '500';
    const { data } = await fetchJson<{ data: Trace[] }>(`/api/traces?service=saras&start=${start}&limit=${limit}`);
    console.log(chartOf(data, drop));
    return;
  }
  const traceId = args.find((arg) => /^[0-9a-f]{16,32}$/.test(arg));
  if (!traceId) throw new Error('give --since <offset or instant>, --recent, or a trace id');
  const { data } = await fetchJson<{ data: Trace[] }>(`/api/traces/${traceId}`);
  if (!data[0]) throw new Error(`no trace ${traceId} in ${BASE}`);
  console.log(chartOf(data, drop));
}

if (import.meta.url === `file://${process.argv[1]}`) void main();
