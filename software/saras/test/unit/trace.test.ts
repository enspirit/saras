// The call tree of the server (decision 0062): a span is nested in the one it runs in, under the same trace, and a call
// to one of the stack's own components carries its trace as a W3C `traceparent` header, never a call to a public host.
import assert from 'node:assert/strict';
import test from 'node:test';
import { span } from '../../src/tooling/events.ts';
import { log, startLogging } from '../../src/tooling/log.ts';
import { tracedFetch } from '../../src/tooling/traced-fetch.ts';

test('a span nested in another is under its trace, with the outer span as its parent', async () => {
  const lines: Record<string, unknown>[] = [];
  startLogging('trace', (line) => lines.push(JSON.parse(line)));
  await span('operation', { operation: 'FetchMailbox' }, () => span('service', { service: 'llm' }, async () => log.trace('inside')));
  const [outer, inner, inside] = lines.filter((line) => String(line.msg).endsWith('.started') || line.msg === 'inside');
  assert.equal(outer?.parent, undefined, 'the root has no parent');
  assert.equal(inner?.trace, outer?.trace);
  assert.equal(inner?.parent, outer?.span);
  assert.equal(inside?.span, inner?.span, 'a line logged inside a span belongs to it');
});

test('a call to the stack\'s own component carries the trace of the span it is made in, as traceparent', async () => {
  const sent: Headers[] = [];
  const inner = (async (_input: unknown, init?: RequestInit) => (sent.push(new Headers(init?.headers)), new Response('{}'))) as typeof fetch;
  const traced = tracedFetch(inner);
  await span('service', { service: 'llm' }, () => traced('http://llm:8080/api/v1/chat/completions'));
  const [headers] = sent;
  assert.match(headers?.get('traceparent') ?? '', /^00-[0-9a-f]{32}-[0-9a-f]{16}-01$/);
});

test('no header to a public host, nor outside a span', async () => {
  const sent: Headers[] = [];
  const inner = (async (_input: unknown, init?: RequestInit) => (sent.push(new Headers(init?.headers)), new Response('{}'))) as typeof fetch;
  const traced = tracedFetch(inner);
  await span('service', { service: 'mail-host:google' }, () => traced('https://gmail.googleapis.com/gmail/v1/users/me/messages'));
  await traced('http://llm:8080/api/v1/models');
  assert.deepEqual(sent.map((headers) => headers.get('traceparent')), [null, null]);
});
