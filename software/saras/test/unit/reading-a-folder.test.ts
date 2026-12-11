// The pure decisions of a fetch that reads a folder two ways (decision 0061): when its reading
// backward starts again, what of a list is read, when its host may be asked again, what holds a
// fetch; how a mark is read, by UID and by time; what a host that says stop says; and the thread
// of each email of a batch.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { answeredBy, placedIn, tooMany } from '../../src/domain/emails/computations/threads.ts';
import type { ThreadHeaders } from '../../src/domain/model/email.ts';
import { PAUSE_MS, UNPROVEN_EVERY_MS, WHOLE_EVERY_MS, askedAgainAt, heldUntil, startsAgain, toRead } from '../../src/domain/mailboxes/computations/reading.ts';
import { batchOf, partsOf } from '../../src/tooling/mail/gmail/batch.ts';
import { MARGIN_MS, sinceMark, uidMarked } from '../../src/tooling/mail/marks.ts';
import { HOST_WAIT_MAX_MS, HOST_WAIT_MS, saysStop, waitUntil } from '../../src/tooling/mail/wait.ts';

const NOW = Date.parse('2026-12-10T12:00:00Z');
const ago = (ms: number): Date => new Date(NOW - ms);

test('the reading backward of a folder starts again after a day, after an hour where its mark is not proven, when a member has it read from its top, when only what is unread is fetched, and when what is wanted of what was sent may have changed', () => {
  const quiet = { top: false, always: false, wanted: false, proven: true, now: NOW };
  const cases: [string, Date, Partial<typeof quiet>, boolean][] = [
    ['read from its top an hour ago', ago(3_600_000), {}, false],
    ['just under an hour ago, its mark not proven', ago(UNPROVEN_EVERY_MS - 1), { proven: false }, false],
    ['an hour ago, its mark not proven', ago(UNPROVEN_EVERY_MS), { proven: false }, true],
    ['just under a day ago', ago(WHOLE_EVERY_MS - 1), {}, false],
    ['a day ago', ago(WHOLE_EVERY_MS), {}, true],
    ['a member has it read from its top', ago(1), { top: true }, true],
    ['only what is unread is fetched', ago(1), { always: true }, true],
    ['what is wanted may have changed', ago(1), { wanted: true }, true],
  ];
  for (const [when, wholeAt, why, expected] of cases) assert.equal(startsAgain({ wholeAt }, { ...quiet, ...why }), expected, when);
});

test('of what a host listed, what is not kept is read, in its order, as far as the fetch may; the rest is left', () => {
  assert.deepEqual(toRead(['a', 'b', 'c', 'd'], new Set(['b']), 2), { ids: ['a', 'c'], left: 1 });
  assert.deepEqual(toRead(['a', 'b'], new Set(['a', 'b']), 50), { ids: [], left: 0 });
  assert.deepEqual(toRead(['a', 'b'], new Set(), 0), { ids: [], left: 2 });
  assert.deepEqual(toRead(['a'], new Set(), -3), { ids: [], left: 1 }, 'a fetch that already brought its fifty reads nothing more');
});

test('a host may be asked again at once when nothing is left, a minute later when something is, and at the time it said when it said stop', () => {
  assert.equal(askedAgainAt({ wait: null, toCome: 0, now: NOW }), null);
  assert.deepEqual(askedAgainAt({ wait: null, toCome: 3, now: NOW }), new Date(NOW + PAUSE_MS));
  assert.deepEqual(askedAgainAt({ wait: new Date(NOW + 120_000), toCome: 3, now: NOW }), new Date(NOW + 120_000));
});

test('what the software does on its own waits for the time kept with the mailbox; a member is held by the stop of a host only', () => {
  const later = { fetch_after: new Date(NOW + 30_000) };
  const cases: [string, { fetch_after: Date | null }, boolean, boolean, Date | null][] = [
    ['nothing kept', { fetch_after: null }, false, false, null],
    ['the time has passed', { fetch_after: ago(1) }, false, true, null],
    ['the software, within the minute', later, false, false, later.fetch_after],
    ['a member, within the minute', later, true, false, null],
    ['a member, the host having said stop', later, true, true, later.fetch_after],
  ];
  for (const [when, mailbox, asked, hostSaidStop, expected] of cases) assert.deepEqual(heldUntil(mailbox, { asked, hostSaidStop, now: NOW }), expected, when);
});

test('a mark that is a time is read from four hours before it, never further back than the days the mailbox looks back', () => {
  const window = ago(7 * 86_400_000);
  assert.deepEqual(sinceMark(window, new Date(NOW).toISOString()), ago(MARGIN_MS));
  assert.deepEqual(sinceMark(window, ago(30 * 86_400_000).toISOString()), window);
  assert.deepEqual(sinceMark(window, 'not a time'), window);
});

test('a mark that is a UID is one of the folder as it is: of another UID validity it names nothing', () => {
  assert.equal(uidMarked('7', '7:42'), 42);
  assert.equal(uidMarked('7', '7:0'), 0, 'an empty folder has a mark');
  for (const other of ['8:42', '2026-12-10T12:00:00.000Z', '7:', '']) assert.equal(uidMarked('7', other), null, other);
});

test('a host says stop with 429, or with a 403 that names a rate or a quota; until the time it says, five minutes when it says none', () => {
  assert.deepEqual([saysStop(429), saysStop(403, '{"reason":"userRateLimitExceeded"}'), saysStop(403, 'forbidden'), saysStop(500)], [true, true, false, false]);
  assert.deepEqual(waitUntil('120', NOW), new Date(NOW + 120_000));
  assert.deepEqual(waitUntil(new Date(NOW + 60_000).toUTCString(), NOW), new Date(NOW + 60_000));
  for (const none of [null, '', 'soon']) assert.deepEqual(waitUntil(none, NOW), new Date(NOW + HOST_WAIT_MS));
  // Whatever a host says, a mailbox is not left alone for more than an hour.
  for (const long of ['999999999', new Date(NOW + 30 * 86_400_000).toUTCString()]) assert.deepEqual(waitUntil(long, NOW), new Date(NOW + HOST_WAIT_MAX_MS));
});

const email = (messageId: string, more: Partial<ThreadHeaders> = {}): ThreadHeaders => ({ providerId: messageId, messageId, threadId: null, refs: '', inReplyTo: '', ...more });

test('each email of a batch is in the thread of the email it answers, kept or earlier in the batch; else in the one of its key, kept or started', () => {
  const batch = [email('<root>'), email('<reply>', { inReplyTo: '<root>' }), email('<deeper>', { inReplyTo: '<reply>' }), email('<kept-answer>', { inReplyTo: '<kept>' }), email('<in-kept-thread>', { refs: '<old-root> <x>' }), email('<alone>')];
  const placed = placedIn(batch, { byMessage: new Map([['<kept>', 7]]), byKey: new Map([['m:<old-root>', 9]]) });
  assert.deepEqual(placed, [{ key: 'm:<root>' }, { key: 'm:<root>' }, { key: 'm:<root>' }, { id: 7 }, { id: 9 }, { key: 'm:<alone>' }]);
  assert.deepEqual(answeredBy(batch, placed), { messages: [], threads: [] }, 'none starts a thread while answering something saras does not hold');
});

test('what the emails that start a thread answer is what the mailbox is asked for: the messages the first of each names, and its thread at the host', () => {
  const nothing = { byMessage: new Map(), byKey: new Map() };
  const batch = [email('<their-answer>', { inReplyTo: '<we-wrote-first>', threadId: 'T1' }), email('<again>', { refs: '<we-wrote-first> <their-answer>', inReplyTo: '<their-answer>', threadId: 'T1' }), email('<other>', { refs: '<a> <b>', inReplyTo: '<b>' }), email('<new>')];
  assert.deepEqual(answeredBy(batch, placedIn(batch, nothing)), { messages: ['<we-wrote-first>', '<a>', '<b>'], threads: ['T1'] });
  const flood = Array.from({ length: 21 }, (_, i) => email(`<m${i}>`, { inReplyTo: `<ours${i}>` }));
  assert.deepEqual([tooMany(answeredBy(flood, placedIn(flood, nothing))), tooMany(answeredBy(flood.slice(1), placedIn(flood.slice(1), nothing)))], [true, false], 'more than twenty are not asked for by name');
});

test('a batch for Gmail is its calls, each a part; its answer is read part by part, with what each says', () => {
  assert.match(batchOf(['/gmail/v1/users/me/messages/a?format=full', '/gmail/v1/users/me/messages/b?format=full']), /^--batch_saras\r\nContent-Type: application\/http\r\nContent-ID: <call-0>\r\n\r\nGET \/gmail\/v1\/users\/me\/messages\/a\?format=full\r\n\r\n--batch_saras[\s\S]*--batch_saras--\r\n$/);
  const answer = ['--b', 'Content-Type: application/http', '', 'HTTP/1.1 200 OK', 'Content-Type: application/json', '', '{"id":"a"}', '--b', 'Content-Type: application/http', '', 'HTTP/1.1 429 Too Many Requests', 'Retry-After: 30', '', '{"error":{}}', '--b--'].join('\r\n');
  assert.deepEqual(partsOf('multipart/mixed; boundary=b', answer), [{ status: 200, retryAfter: null, body: '{"id":"a"}' }, { status: 429, retryAfter: '30', body: '{"error":{}}' }]);
  assert.deepEqual(partsOf('application/json', answer), []);
});
