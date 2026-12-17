// What a device keeps of saras (web/kept-interface.ts): the files of the interface, never an answer of the API.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { asksForInterface, mayBeKept, toKeep } from '../../web/kept-interface.ts';

const HERE = 'https://saras.example';

test('a request asks for the interface when it reads a file of this address that is not of the API', () => {
  const cases: [string, string, boolean][] = [
    ['GET', '/', true],
    ['GET', '/js/app.js', true],
    ['GET', '/brand/theme.css', true],
    ['GET', '/js/i18n/fr.json', true],
    ['GET', `${HERE}/js/chunk-ABC.js`, true],
    // Nothing of the API: what is signed in, a list of threads, an email, a file attached.
    ['GET', '/api/me', false],
    ['GET', '/api/emails/12/attachments/1', false],
    ['GET', '/api', false],
    ['GET', `${HERE}/api/boards?since=1`, false],
    // No write, nothing of another address; a file whose name only begins as the API's does is a file.
    ['POST', '/js/app.js', false],
    ['GET', 'https://elsewhere.example/js/app.js', false],
    ['GET', '/apiary.css', true],
  ];
  for (const [method, url, expected] of cases) assert.equal(asksForInterface(method, url, HERE), expected, `${method} ${url}`);
});

test('an answer is kept when it is whole, of this address, and does not say to keep nothing of it', () => {
  const cases: [{ ok: boolean; type: string; cacheControl: string | null }, boolean][] = [
    [{ ok: true, type: 'basic', cacheControl: null }, true],
    [{ ok: true, type: 'basic', cacheControl: 'public, max-age=0' }, true],
    [{ ok: true, type: 'basic', cacheControl: 'no-cache' }, true],
    [{ ok: true, type: 'basic', cacheControl: 'no-store' }, false],
    [{ ok: true, type: 'basic', cacheControl: 'private, No-Store' }, false],
    [{ ok: false, type: 'basic', cacheControl: null }, false],
    [{ ok: true, type: 'opaque', cacheControl: null }, false],
    [{ ok: true, type: 'opaqueredirect', cacheControl: null }, false],
  ];
  for (const [answer, expected] of cases) assert.equal(mayBeKept(answer), expected, JSON.stringify(answer));
});

test('of what a page loaded, the files of the interface are kept, each once', () => {
  const loaded = ['/', `${HERE}/js/app.js`, `${HERE}/js/app.js`, `${HERE}/api/me`, `${HERE}/brand/brand.json`, 'https://elsewhere.example/font.woff2', `${HERE}/js/design.css?v=2`];
  assert.deepEqual(toKeep(loaded, HERE), ['/', '/js/app.js', '/brand/brand.json', '/js/design.css?v=2']);
});
