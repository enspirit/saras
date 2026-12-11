// A message sequence chart of what happened since an instant, from Jaeger (decision 0062): the exchanges among the components of the
// stack, in the order they happened, across all the traces of that time. Mermaid `sequenceDiagram`, for any markdown preview.
//
//   node world/jaeger/sequence.ts --since 10m                    the exchanges of the last ten minutes
//   node world/jaeger/sequence.ts --since 2026-12-11T13:00Z      since that instant
//   node world/jaeger/sequence.ts --since 1h --level operations  the members' operations, not the calls under them
//   node world/jaeger/sequence.ts --since 1h --drop probe,job,state,service:llm
//   node world/jaeger/sequence.ts <traceId>                      one trace; --recent lists the latest ones
//
// `--drop` and what it names are in query.ts. The participants are in a natural order: Member, Clock, saras, Storage, then the others.
import { dropOf, instantOf, keptSpans, parentOf, serviceOf, tagsOf, tracesSince, traceById, BASE, fetchJson } from './query.ts';
import type { Span, Trace } from './query.ts';

/** What the chart draws: `detail` is every exchange, `operations` what members and the clock asked of the server. */
export type Level = 'detail' | 'operations';

/** A component of the stack, as the chart names it. */
const componentOf = (service: string): { id: string; label: string } => {
  const named: Record<string, string> = { llm: 'LLM', 'mail-host:google': 'Google', 'mail-host:microsoft': 'Microsoft', 'mail-host:imap': 'IMAP' };
  const label = named[service] ?? service;
  return { id: label.replace(/[^A-Za-z0-9]/g, ''), label };
};

/** The natural order of the participants, left to right: who asks first, then the server, its storage, then what it calls. */
const RANK: Record<string, number> = { Member: 0, Clock: 1, saras: 2, Storage: 3 };

interface Event { at: number; text: string; participants: Map<string, string> }

/** The names of the operations a span ran, below it, in the order they ran. */
function operationsUnder(spans: Span[], root: Span): string[] {
  const below = new Set<string>([root.spanID]);
  const names: string[] = [];
  for (const span of [...spans].sort((a, b) => a.startTime - b.startTime)) {
    const parent = parentOf(span);
    if (parent && below.has(parent)) {
      below.add(span.spanID);
      if (span.operationName === 'operation') names.push(String(tagsOf(span).operation ?? ''));
    }
  }
  return [...new Set(names.filter(Boolean))];
}

/** The events of a trace, each at the time it happened, for the level asked. */
function eventsOf(trace: Trace, drop: Set<string>, level: Level): Event[] {
  const kept = keptSpans(trace, drop);
  const answerOf = (span: Span): string => {
    const child = trace.spans.find((other) => parentOf(other) === span.spanID && serviceOf(trace, other) !== 'saras');
    const tags = child ? tagsOf(child) : tagsOf(span);
    return String(tags.status ?? tags.outcome ?? 'ok');
  };
  const events: Event[] = [];
  for (const span of kept) {
    if (serviceOf(trace, span) !== 'saras') continue;
    const tags = tagsOf(span);
    const start = span.startTime;
    const end = span.startTime + span.duration;
    const participants = new Map<string, string>([['saras', 'saras']]);
    const asked = (who: string, label: string, text: string, reply: string): void => {
      participants.set(who, label);
      events.push({ at: start, text: `${label === 'saras' ? 'Member' : who}->>saras: ${text}`, participants }, { at: end, text: `saras-->>${who}: ${reply}`, participants });
    };
    if (span.operationName === 'api') {
      const operations = level === 'operations' ? operationsUnder(kept, span) : [];
      const text = level === 'operations' && operations.length ? operations.join(', ') : `${tags.method ?? ''} ${tags.route ?? ''}`;
      participants.set('Member', 'Member');
      events.push({ at: start, text: `Member->>saras: ${text}`, participants }, { at: end, text: `saras-->>Member: ${tags.status ?? tags.outcome ?? ''}`, participants });
    } else if (span.operationName === 'job') {
      const operations = level === 'operations' ? operationsUnder(kept, span) : [];
      participants.set('Clock', 'Clock');
      const text = level === 'operations' && operations.length ? operations.join(', ') : `job ${tags.job ?? ''}`;
      events.push({ at: start, text: `Clock->>saras: ${text}`, participants }, { at: end, text: `saras-->>Clock: ${tags.outcome ?? ''}`, participants });
    } else if (level === 'detail' && span.operationName === 'operation') {
      events.push({ at: start, text: `Note over saras: ${tags.operation ?? ''} (${tags.trigger ?? ''})`, participants });
    } else if (level === 'detail' && span.operationName === 'service') {
      const { id, label } = componentOf(String(tags.service ?? ''));
      asked(id, label, String(tags.call ?? ''), answerOf(span));
    } else if (level === 'detail' && span.operationName === 'state') {
      participants.set('Storage', 'Storage');
      const rows = Number(tags.rows ?? 0);
      events.push({ at: start, text: `saras->>Storage: ${tags.verb ?? ''} ${tags.tables ?? ''}`, participants }, { at: end, text: `Storage-->>saras: ${rows} ${rows === 1 ? 'row' : 'rows'}`, participants });
    }
  }
  return events;
}

/** The chart of many traces: their events merged in time, each participant declared once, in the natural order. */
export function chartOf(traces: Trace[], drop = dropOf(), level: Level = 'detail'): string {
  const events = traces.flatMap((trace) => eventsOf(trace, drop, level)).sort((a, b) => a.at - b.at);
  const seen = new Map<string, string>([['saras', 'saras']]);
  for (const event of events) for (const [id, label] of event.participants) if (!seen.has(id)) seen.set(id, label);
  const ordered = [...seen].sort(([a], [b]) => (RANK[a] ?? 10) - (RANK[b] ?? 10));
  const declared = ordered.map(([id, label]) => `  participant ${id} as ${label}`);
  return ['sequenceDiagram', ...declared, ...events.map((event) => `  ${event.text.replace(/[;#]/g, ',')}`)].join('\n');
}

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const option = (name: string): string | undefined => {
    const at = args.indexOf(name);
    return at >= 0 ? args[at + 1] : undefined;
  };
  const drop = dropOf(option('--drop'));
  const level = (option('--level') ?? 'detail') as Level;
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
    console.log(chartOf(await tracesSince(instantOf(since)), drop, level));
    return;
  }
  const traceId = args.find((arg) => /^[0-9a-f]{16,32}$/.test(arg));
  if (!traceId) throw new Error('give --since <offset or instant>, --recent, or a trace id');
  const trace = await traceById(traceId);
  if (!trace) throw new Error(`no trace ${traceId} in ${BASE}`);
  console.log(chartOf([trace], drop, level));
}

if (import.meta.url === `file://${process.argv[1]}`) void main();
