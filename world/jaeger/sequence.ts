// A message sequence chart of a trace, from Jaeger (decision 0062): who asked whom what, in order, and what came back. Jaeger
// draws the tree of a trace; this draws its exchanges, as a Mermaid `sequenceDiagram` that any markdown preview shows.
//
//   node world/jaeger/sequence.ts --recent              the latest traces of saras: id, what started them, duration
//   node world/jaeger/sequence.ts <traceId>             the chart of one of them, on the standard output
//
// JAEGER_URL says where the interface answers (http://localhost:7260 by default, the development stack's).
const BASE = process.env.JAEGER_URL ?? 'http://localhost:7260';

interface Tag { key: string; value: unknown }
interface Span { spanID: string; operationName: string; startTime: number; duration: number; processID: string; tags: Tag[]; references: { refType: string; spanID: string }[] }
interface Trace { traceID: string; spans: Span[]; processes: Record<string, { serviceName: string }> }

const tagsOf = (span: Span): Record<string, unknown> => Object.fromEntries(span.tags.map((tag) => [tag.key, tag.value]));
const parentOf = (span: Span): string | undefined => span.references.find((ref) => ref.refType === 'CHILD_OF')?.spanID;

/** The participant of a call a component is asked: its name in the chart, one word, and what it is called. */
const componentOf = (service: string): { id: string; label: string } => {
  const named: Record<string, string> = { llm: 'LLM', 'mail-host:google': 'Google', 'mail-host:microsoft': 'Microsoft', 'mail-host:imap': 'IMAP' };
  const label = named[service] ?? service;
  return { id: label.replace(/[^A-Za-z0-9]/g, ''), label };
};

/** A trace as a chart: the calls, in the order they were made and answered, and the nodes they run in. */
export function chartOf(trace: Trace): string {
  const service = (span: Span): string => trace.processes[span.processID]?.serviceName ?? '';
  const answerOf = (span: Span): string => {
    const child = trace.spans.find((other) => parentOf(other) === span.spanID && service(other) !== 'saras');
    const tags = child ? tagsOf(child) : tagsOf(span);
    return String(tags.status ?? tags.outcome ?? 'ok');
  };
  const participants = new Map<string, string>([['saras', 'saras']]);
  type Event = { at: number; text: string };
  const events: Event[] = [];
  for (const span of [...trace.spans].sort((a, b) => a.startTime - b.startTime)) {
    const tags = tagsOf(span);
    const start = span.startTime;
    const end = span.startTime + span.duration;
    if (service(span) === 'saras' && span.operationName === 'api') {
      participants.set('Member', 'Member');
      events.push({ at: start, text: `Member->>saras: ${tags.method ?? ''} ${tags.route ?? ''}` }, { at: end, text: `saras-->>Member: ${tags.status ?? tags.outcome ?? ''}` });
    } else if (service(span) === 'saras' && span.operationName === 'job') {
      participants.set('Clock', 'Clock');
      events.push({ at: start, text: `Clock->>saras: job ${tags.job ?? ''}` }, { at: end, text: `saras-->>Clock: ${tags.outcome ?? ''}` });
    } else if (service(span) === 'saras' && span.operationName === 'operation') {
      events.push({ at: start, text: `Note over saras: ${tags.operation ?? ''} (${tags.trigger ?? ''})` });
    } else if (service(span) === 'saras' && span.operationName === 'service') {
      const { id, label } = componentOf(String(tags.service ?? ''));
      participants.set(id, label);
      events.push({ at: start, text: `saras->>${id}: ${tags.call ?? ''}` }, { at: end, text: `${id}-->>saras: ${answerOf(span)}` });
    }
  }
  const declared = [...participants].map(([id, label]) => `  participant ${id} as ${label}`);
  const lines = events.sort((a, b) => a.at - b.at).map((event) => `  ${event.text.replace(/[;#]/g, ',')}`);
  return ['sequenceDiagram', ...declared, ...lines].join('\n');
}

async function main(): Promise<void> {
  const argument = process.argv[2];
  if (!argument) throw new Error('give a trace id, or --recent');
  if (argument === '--recent') {
    const { data } = (await (await fetch(`${BASE}/api/traces?service=saras&limit=20`)).json()) as { data: Trace[] };
    for (const trace of data) {
      const root = trace.spans.find((span) => !parentOf(span));
      if (root && tagsOf(root).probe) continue;
      console.log(`${trace.traceID}  ${root?.operationName ?? '?'} ${JSON.stringify(root ? tagsOf(root) : {})}  ${trace.spans.length} spans`);
    }
    return;
  }
  const { data } = (await (await fetch(`${BASE}/api/traces/${argument}`)).json()) as { data: Trace[] };
  const [trace] = data;
  if (!trace) throw new Error(`no trace ${argument} in ${BASE}`);
  console.log(chartOf(trace));
}

if (import.meta.url === `file://${process.argv[1]}`) void main();
