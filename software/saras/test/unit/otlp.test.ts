// The spans sent to a tracer (tooling/otlp.ts, decision 0062): the OTLP/HTTP JSON body names each span's trace, span and parent,
// its times in nanoseconds, its status, and carries only the fields the log names.
import assert from 'node:assert/strict';
import test from 'node:test';
import { attributesOf, otlpBody, traceSink } from '../../src/tooling/otlp.ts';
import type { Ended } from '../../src/tooling/otlp.ts';

const span: Ended = { name: 'operation', trace: '0'.repeat(32), span: '1'.repeat(16), parent: '2'.repeat(16), start: 1_000, end: 1_250, attributes: { operation: 'FetchMailbox' }, failed: false };

/** The spans of a body, as OTLP/JSON names them. */
const spansOf = (body: unknown): Record<string, unknown>[] => (body as { resourceSpans: { scopeSpans: { spans: Record<string, unknown>[] }[] }[] }).resourceSpans[0]!.scopeSpans[0]!.spans;

test('a span is encoded as OTLP/JSON: its ids, its parent, its times in nanoseconds, its status', () => {
  assert.deepEqual(spansOf(otlpBody([span]))[0], {
    traceId: '0'.repeat(32),
    spanId: '1'.repeat(16),
    parentSpanId: '2'.repeat(16),
    name: 'operation',
    kind: 1,
    startTimeUnixNano: '1000000000',
    endTimeUnixNano: '1250000000',
    attributes: [{ key: 'operation', value: { stringValue: 'FetchMailbox' } }],
    status: { code: 1 },
  });
});

test('a root has no parent, and a failure is an error status', () => {
  const encoded = spansOf(otlpBody([{ ...span, parent: undefined, failed: true }]))[0]!;
  assert.equal('parentSpanId' in encoded, false);
  assert.deepEqual(encoded.status, { code: 2 });
});

test('only the fields the log names are sent, and only as simple values', () => {
  assert.deepEqual(attributesOf({ operation: 'X', mailbox: 7, password: 'secret', subject: 'mail', folder: 'f-1a2b3c4d', nested: { a: 1 } }), { operation: 'X', mailbox: 7, folder: 'f-1a2b3c4d' });
});

test('queued spans are sent to the collector in one request, once the period is up', async () => {
  const sent: { url: string; spans: number }[] = [];
  const fake = (async (url: URL | string, init?: RequestInit) => {
    sent.push({ url: String(url), spans: spansOf(JSON.parse(String(init?.body)))?.length ?? 0 });
    return new Response('', { status: 200 });
  }) as typeof fetch;
  const sink = traceSink('http://jaeger:4318', fake, 20);
  sink(span);
  sink(span);
  await new Promise((resolve) => setTimeout(resolve, 80));
  assert.deepEqual(sent, [{ url: 'http://jaeger:4318/v1/traces', spans: 2 }]);
});
