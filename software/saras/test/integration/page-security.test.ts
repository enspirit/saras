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
