// The pages of the interface: what the browser is told it may run and style.
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { startStack } from '../support/stack.ts';
import type { Stack } from '../support/stack.ts';

let stack: Stack;
before(async () => (stack = await startStack()));
after(() => stack.stop());

test('a page allows only its own files: nothing written into it is run, nor styles it', async () => {
  for (const path of ['/', '/index.html', '/styleguide.html']) {
    const page = await fetch(stack.url + path);
    const policy = page.headers.get('content-security-policy') ?? '';
    assert.equal(page.status, 200, path);
    assert.match(page.headers.get('content-type') ?? '', /^text\/html/, path);
    assert.equal(policy, "default-src 'self';style-src 'self';frame-ancestors 'none';base-uri 'none';form-action 'self'", path);
    assert.ok(!policy.includes('unsafe-inline') && !policy.includes('nonce-'), 'nothing inline is allowed');
  }
});

test('every answer carries the headers that keep it to itself: a page, a file, an answer of the API', async () => {
  for (const path of ['/', '/design/base.css', '/api/public', '/api/nowhere']) {
    const { headers } = await fetch(stack.url + path);
    assert.match(headers.get('content-security-policy') ?? '', /frame-ancestors 'none'/, path);
    assert.equal(headers.get('x-frame-options'), 'DENY', path);
    assert.equal(headers.get('x-content-type-options'), 'nosniff', path);
    assert.equal(headers.get('referrer-policy'), 'no-referrer', path);
    assert.equal(headers.get('cross-origin-opener-policy'), 'same-origin', path);
    assert.equal(headers.get('cross-origin-resource-policy'), 'same-origin', path);
    assert.equal(headers.get('strict-transport-security'), 'max-age=31536000', `${path}: this host only, not the others of its domain`);
    assert.equal(headers.get('x-powered-by'), null, path);
  }
});

test('what installs saras on a device is served to anybody, says nothing of anyone, and is asked for again at each visit', async () => {
  const answer = await fetch(`${stack.url}/manifest.webmanifest`);
  assert.equal(answer.status, 200);
  assert.match(answer.headers.get('content-type') ?? '', /^application\/manifest\+json/);
  assert.equal(answer.headers.get('cache-control'), 'no-cache');
  const manifest = (await answer.json()) as { name: string; start_url: string; display: string; icons: { src: string }[] };
  assert.deepEqual([manifest.name, manifest.start_url, manifest.display], ['saras', '/', 'standalone']);
  for (const { src } of manifest.icons) assert.equal((await fetch(stack.url + src)).status, 200, src);
});

test('an answer of the API says to keep nothing of it, which the worker of a device goes by', async () => {
  for (const path of ['/api/public', '/api/me', '/api/nowhere']) assert.equal((await fetch(stack.url + path)).headers.get('cache-control'), 'no-store', path);
});
