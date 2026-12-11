// A message sequence chart of what happened since an instant, from Jaeger (decision 0062): the exchanges among the components of the
// stack, in the order they happened, across all the traces of that time. Mermaid `sequenceDiagram`, for any markdown preview.
//
//   node world/jaeger/sequence.ts --since 10m                    the exchanges of the last ten minutes
//   node world/jaeger/sequence.ts --since 2026-12-11T13:00Z      since that instant
//   node world/jaeger/sequence.ts --since 1h --level systemic    the verbs alone: who asks whom to do what
//   node world/jaeger/sequence.ts --since 1h --drop probe,job,state,service:llm
//   node world/jaeger/sequence.ts <traceId>                      one trace; --recent lists the latest ones
//
// `--drop` and what it names are in query.ts. The participants are in a natural order: Member, Clock, saras, Storage, then the others.
import { dropOf, instantOf, keptSpans, parentOf, serviceOf, tagsOf, tracesSince, traceById, BASE, fetchJson } from './query.ts';
import type { Span, Trace } from './query.ts';

/** What the chart draws: `detail` is every exchange, with its results and timings; `systemic` is the verbs alone, a component asking another. */
export type Level = 'detail' | 'systemic';

/** A component of the stack, as the chart names it. */
const componentOf = (service: string): { id: string; label: string } => {
  const named: Record<string, string> = { llm: 'LLM', 'mail-host:google': 'Google', 'mail-host:microsoft': 'Microsoft', 'mail-host:imap': 'IMAP' };
  const label = named[service] ?? service;
  return { id: label.replace(/[^A-Za-z0-9]/g, ''), label };
};

/** The natural order of the participants, left to right: who asks first, then the server, its storage, then what it calls. */
const RANK: Record<string, number> = { Member: 0, Clock: 1, saras: 2, Storage: 3 };

interface Event { at: number; text: string; participants: Map<string, string> }

/** The operations a span ran, below it, in the order they ran: each with its outcome, and the refusal's code if it was refused. */
function operationsUnder(spans: Span[], root: Span): { name: string; outcome: string; code?: string }[] {
  const below = new Set<string>([root.spanID]);
  const ran: { name: string; outcome: string; code?: string }[] = [];
  for (const span of [...spans].sort((a, b) => a.startTime - b.startTime)) {
    const parent = parentOf(span);
    if (parent && below.has(parent)) {
      below.add(span.spanID);
      const tags = tagsOf(span);
      if (span.operationName === 'operation') ran.push({ name: String(tags.operation ?? ''), outcome: String(tags.outcome ?? 'ok'), code: tags.code === undefined ? undefined : String(tags.code) });
    }
  }
  return ran.filter((operation) => operation.name);
}

/** What a reply says at the operations level: the answer, the operations' outcome (a refusal by its code), and how long it took. */
function outcomeText(status: unknown, ran: { outcome: string; code?: string }[], span: Span): string {
  const refused = ran.find((operation) => operation.outcome !== 'ok');
  const outcome = refused ? (refused.outcome === 'refused' ? `refused: ${refused.code ?? ''}` : refused.outcome) : 'ok';
  return `${status ?? ''} ${outcome} ${Math.round(span.duration / 1000)} ms`.trim();
}

/** The verb of a statement on the state, as the chart writes it: `Read(accounts)`, `Set(folder_marks.mark, behind)`. */
const verbOfStatement = (tags: Record<string, unknown>): string => {
  const op = String(tags.op ?? (tags.verb === 'read' ? 'read' : 'write'));
  const name = op.charAt(0).toUpperCase() + op.slice(1);
  const tables = String(tags.tables ?? '');
  const columns = String(tags.columns ?? '');
  const target = columns && tables ? `${tables}.${columns}` : tables;
  return target ? `${name}(${target})` : name;
};

/** The events of a trace, each at the time it happened, for the level asked. At `systemic`, only the verbs, and a reply only when it matters. */
function eventsOf(trace: Trace, drop: Set<string>, level: Level): Event[] {
  const kept = keptSpans(trace, drop);
  const systemic = level === 'systemic';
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
    if (span.operationName === 'api' || span.operationName === 'job') {
      const ran = operationsUnder(kept, span);
      const who = span.operationName === 'api' ? 'Member' : 'Clock';
      participants.set(who, who);
      const asking = ran.length ? ran.map((operation) => operation.name).join(', ') : span.operationName === 'api' ? `${tags.method ?? ''} ${tags.route ?? ''}` : `job ${tags.job ?? ''}`;
      events.push({ at: start, text: `${who}->>saras: ${asking}`, participants });
      const refused = ran.find((operation) => operation.outcome !== 'ok');
      if (systemic) {
        if (refused) events.push({ at: end, text: `saras-->>${who}: ${refused.outcome === 'refused' ? `refused ${refused.code ?? ''}` : refused.outcome}`, participants });
      } else {
        events.push({ at: end, text: `saras-->>${who}: ${outcomeText(tags.status, ran, span)}`, participants });
      }
    } else if (!systemic && span.operationName === 'operation') {
      events.push({ at: start, text: `Note over saras: ${tags.operation ?? ''} (${tags.trigger ?? ''})`, participants });
    } else if (span.operationName === 'service') {
      const { id, label } = componentOf(String(tags.service ?? ''));
      participants.set(id, label);
      events.push({ at: start, text: `saras->>${id}: ${tags.call ?? ''}${systemic ? '()' : ''}`, participants });
      if (!systemic) events.push({ at: end, text: `${id}-->>saras: ${answerOf(span)}`, participants });
      else if (tags.outcome === 'failed') events.push({ at: end, text: `${id}-->>saras: failed`, participants });
    } else if (span.operationName === 'state') {
      participants.set('Storage', 'Storage');
      const rows = Number(tags.rows ?? 0);
      events.push({ at: start, text: `saras->>Storage: ${systemic ? verbOfStatement(tags) : `${tags.verb ?? ''} ${tags.tables ?? ''}`}`, participants });
      if (!systemic) events.push({ at: end, text: `Storage-->>saras: ${rows} ${rows === 1 ? 'row' : 'rows'}`, participants });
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
