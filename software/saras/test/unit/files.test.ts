// A file a member attaches to what they write (decision 0073): what is kept of what was given, and what leaves with a message.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { FILES_AT_MOST, FILES_COUNT_AT_MOST } from '../../shared/file-to-send.ts';
import { attachmentsKept, fileName, fileToKeep, mediaType, outgoing } from '../../src/domain/emails/computations/files.ts';
import type { FileGiven } from '../../src/domain/model/file-to-send.ts';
import type { Verdict } from '../../src/domain/refusal.ts';
import { buildRawNewEmail } from '../../src/tooling/mail/mime.ts';

const said = (verdict: Verdict<unknown>): string => (verdict.ok ? 'ok' : verdict.refusal.problem.code);
const hello = { name: 'quote.txt', type: 'text/plain', content: 'SGVsbG8=' };

test('a file may wait when it has a name and a content, and with the others is what a message carries', () => {
  const cases: [string, FileGiven, { size: number }[], string][] = [
    ['a text of five bytes', hello, [], 'ok'],
    ['no name', { ...hello, name: '  ' }, [], 'files.nameRequired'],
    ['a name that is no text', { ...hello, name: 12 }, [], 'files.nameRequired'],
    ['no content', { ...hello, content: '' }, [], 'files.empty'],
    ['a content that is no text', { ...hello, content: undefined }, [], 'files.empty'],
    ['a content that is no base64', { ...hello, content: 'not base64!' }, [], 'files.empty'],
    ['a base64 cut short', { ...hello, content: 'SGVsbG8' }, [], 'files.empty'],
    ['as many files as a message carries wait already', hello, Array.from({ length: FILES_COUNT_AT_MOST }, () => ({ size: 1 })), 'files.tooMany'],
    ['with those that wait, exactly what a message carries', hello, [{ size: FILES_AT_MOST - 5 }], 'ok'],
    ['with those that wait, a byte too many', hello, [{ size: FILES_AT_MOST - 4 }], 'files.tooLarge'],
  ];
  for (const [name, given, waiting, expected] of cases) assert.equal(said(fileToKeep(given, waiting)), expected, name);
});

test('what is kept of a file is its last name, a media type, its bytes counted, and its content as given', () => {
  const kept = fileToKeep({ name: 'C:\\Users\\me\\Quote "2026".pdf', type: 'Application/PDF', content: 'AAEC' }, []);
  assert.deepEqual(kept.ok && kept.value, { name: 'Quote 2026.pdf', type: 'application/pdf', size: 3, content: 'AAEC' });
  assert.equal(fileName('../../etc/passwd'), 'passwd');
  assert.equal(fileName(`a\r\nb.txt`), 'ab.txt');
  assert.equal(fileName('x'.repeat(300)).length, 200);
  assert.deepEqual([mediaType('text/plain'), mediaType('nonsense'), mediaType(undefined), mediaType('text/plain; charset=x')], ['text/plain', 'application/octet-stream', 'application/octet-stream', 'application/octet-stream']);
  const sizes = ['QQ==', 'QUI=', 'QUJD'].map((content) => fileToKeep({ ...hello, content }, []));
  assert.deepEqual(sizes.map((verdict) => verdict.ok && verdict.value.size), [1, 2, 3]);
});

test('files leave as their bytes, and the email kept says the name, type and size of each, never their content', () => {
  const waiting = [{ name: 'quote.txt', type: 'text/plain', size: 5, content: 'SGVsbG8=' }];
  assert.deepEqual(outgoing(waiting), [{ name: 'quote.txt', type: 'text/plain', content: Buffer.from('Hello') }]);
  assert.equal(attachmentsKept(waiting), '[{"name":"quote.txt","type":"text/plain","size":5}]');
});

test('a message carries its files as attachments, and one that has none is as it was', async () => {
  const email = { account: { email: 'me@corp.example', display_name: 'Atelier Nord' }, subject: 'Quote', to: ['lea@fournil.example'], cc: [], bcc: [], html: '<p>Here it is.</p>', messageId: '<new-2@corp.example>' };
  const raw = (await buildRawNewEmail({ ...email, files: outgoing([{ name: 'quote.txt', type: 'text/plain', size: 5, content: 'SGVsbG8=' }]) })).toString('utf8');
  assert.match(raw, /^Content-Type: multipart\/mixed;/m);
  assert.match(raw, /^Content-Disposition: attachment; filename=quote.txt\r$/m);
  assert.match(raw, /^SGVsbG8=\r$/m);
  assert.doesNotMatch((await buildRawNewEmail({ ...email, files: [] })).toString('utf8'), /multipart\/mixed|Content-Disposition: attachment/);
});
