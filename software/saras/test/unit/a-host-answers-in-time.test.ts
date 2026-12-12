// A host that does not answer is given up on: what is handed over is not left leaving for ever. No network: the fetch is a stand-in.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { withinTime } from '../../src/tooling/fetch.ts';
import type { Fetch } from '../../src/tooling/fetch.ts';

/** A host that answers only when it is given up on. */
const silent: Fetch = (_input, init) => new Promise((_resolve, reject) => init!.signal!.addEventListener('abort', () => reject(init!.signal!.reason)));

test('a call to a host that says nothing ends when its time is up, and one that answers is not touched', async () => {
  // The timer of a call that gives up keeps no process alive: the test waits for it with one of its own.
  const waited = setTimeout(() => undefined, 5_000);
  await assert.rejects(withinTime(silent, 20)('https://host.example/'), { name: 'TimeoutError' }).finally(() => clearTimeout(waited));
  const answers: Fetch = async (_input, init) => new Response(init?.signal ? 'timed' : 'free');
  assert.equal(await (await withinTime(answers)('https://host.example/')).text(), 'timed');
});

test('a call that says itself when it gives up keeps its say', async () => {
  const own = AbortSignal.timeout(60_000);
  let given: AbortSignal | null | undefined;
  const seen: Fetch = async (_input, init) => ((given = init?.signal), new Response(''));
  await withinTime(seen, 20)('https://host.example/', { signal: own });
  assert.equal(given, own);
});
