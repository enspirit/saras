// A message that carries files, as each mail host is handed it (decision 0073): Gmail in bytes at its upload address, Microsoft
// Graph file by file on a draft, a large one in pieces at the address Graph gives for it. The hosts here answer as their
// documentation says they do; none of this was run against Google or Microsoft. Run alone with
//   node --test test/unit/files-leave-by-the-hosts.test.ts
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Email } from '../../src/domain/model/email.ts';
import type { OutgoingNewEmail } from '../../src/domain/model/new-email.ts';
import type { OutgoingReply } from '../../src/domain/model/reply.ts';
import { whyNotDelivered } from '../../src/domain/replying/computations/leaving.ts';
import { createGmailProvider } from '../../src/tooling/mail/gmail.ts';
import { related } from '../../src/tooling/mail/gmail/upload.ts';
import { createGraphProvider } from '../../src/tooling/mail/graph.ts';
import { PIECE, pieces, WHOLE_UNDER } from '../../src/tooling/mail/graph/attaching.ts';

const account = { email: 'me@corp.example', display_name: 'Atelier Nord' };
const file = (size: number, name = 'plan.pdf') => ({ name, type: 'application/pdf', content: Buffer.alloc(size, 7) });
const newEmail = (files: OutgoingNewEmail['files']): OutgoingNewEmail => ({ subject: 'The plan', to: ['lea@fournil.example'], cc: [], bcc: [], html: '<p>Here it is.</p>', messageId: '<new-1@corp.example>', files });
const reply = (files: OutgoingReply['files']): OutgoingReply => ({ email: { providerId: 'm-3', threadId: 't-9', subject: 'A plan?', messageId: '<theirs@fournil.example>' } as Email, to: ['lea@fournil.example'], cc: [], bcc: [], html: '<p>Here.</p>', language: 'en', messageId: '<ours@corp.example>', files });

interface Asked {
  method: string;
  address: string;
  headers: Record<string, string>;
  body: Buffer;
}

/** A host that keeps what it was asked, and answers each call with what `answer` says of it. */
function host(answer: (asked: Asked) => Response) {
  const asked: Asked[] = [];
  const fetchImpl = (async (url: string | URL | Request, init?: RequestInit) => {
    const body = typeof init?.body === 'string' ? Buffer.from(init.body) : Buffer.from((init?.body as Uint8Array | undefined) ?? []);
    const one = { method: init?.method ?? 'GET', address: String(url), headers: (init?.headers ?? {}) as Record<string, string>, body };
    asked.push(one);
    return answer(one);
  }) as typeof fetch;
  return { asked, access: { getAccessToken: async () => 'a-token', fetchImpl } };
}

const json = (body: unknown, status = 200): Response => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

test('the body of an upload to Gmail is what it is told of the message, then the message in bytes', () => {
  const { type, body } = related({ threadId: 't-9' }, Buffer.from('Subject: x\r\n\r\nHello'), 'b1');
  assert.equal(type, 'multipart/related; boundary=b1');
  assert.equal(body.toString(), '--b1\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n{"threadId":"t-9"}\r\n--b1\r\nContent-Type: message/rfc822\r\n\r\nSubject: x\r\n\r\nHello\r\n--b1--');
});

test('Gmail is handed a message with files at its upload address, in the thread it answers; one without, as text in JSON', async () => {
  const gmail = host(() => json({ id: 'g1', threadId: 't-9' }));
  const provider = createGmailProvider(account, gmail.access);
  assert.deepEqual(await provider.send(reply([file(10)])), { messageId: '<ours@corp.example>', providerId: 'g1' });
  const [upload] = gmail.asked as [Asked];
  assert.equal(upload.address, 'https://gmail.googleapis.com/upload/gmail/v1/users/me/messages/send?uploadType=multipart');
  assert.match(upload.headers['content-type']!, /^multipart\/related; boundary=saras-/);
  assert.equal(upload.headers.authorization, 'Bearer a-token');
  assert.match(upload.body.toString(), /\{"threadId":"t-9"\}\r\n--saras-[^\r]+\r\nContent-Type: message\/rfc822\r\n\r\n[\s\S]*filename=plan.pdf/);
  assert.equal((await provider.begin(newEmail([file(10)]))).threadId, 't-9');
  assert.match(gmail.asked[1]!.body.toString(), /^--saras-[^\r]+\r\nContent-Type: application\/json; charset=UTF-8\r\n\r\n\{\}\r\n/);
  await provider.begin(newEmail([]));
  assert.equal(gmail.asked[2]!.address, 'https://gmail.googleapis.com/gmail/v1/users/me/messages/send');
  assert.equal(typeof JSON.parse(gmail.asked[2]!.body.toString()).raw, 'string');
});

test('a file is uploaded to Graph in pieces of 4 MB at most, in order, each saying where it stands in the whole', () => {
  const cases: [string, number, number, { from: number; to: number }[]][] = [
    ['less than a piece', 5, 4, [{ from: 0, to: 3 }, { from: 4, to: 4 }]],
    ['exactly pieces', 8, 4, [{ from: 0, to: 3 }, { from: 4, to: 7 }]],
    ['one piece', 3, 4, [{ from: 0, to: 2 }]],
  ];
  for (const [name, size, piece, expected] of cases) assert.deepEqual(pieces(size, piece), expected, name);
  assert.ok(PIECE <= 4 * 1024 * 1024);
});

/** Graph, as far as a message with files asks it: a draft, a session for a large file, and its pieces at another address. */
const graph = (refusing = '') =>
  host(({ method, address }) => {
    if (refusing && address.includes(refusing)) return json({ error: { code: 'ErrorMessageSizeExceeded' } }, 413);
    if (address.startsWith('https://outlook.office.example/')) return json({}, 200);
    if (address.endsWith('/createUploadSession')) return json({ uploadUrl: 'https://outlook.office.example/upload/1?authtoken=secret', nextExpectedRanges: ['0-'] }, 201);
    if (address.endsWith('/send')) return new Response(null, { status: 202 });
    if (method === 'DELETE') return new Response(null, { status: 204 });
    return json({ id: 'draft-1', internetMessageId: '<theirs-2@corp.example>', conversationId: 'c-1', body: { content: '' } }, 201);
  });

test('Graph is given a file under 3 MB whole, and a larger one by a session, in pieces put without our access', async () => {
  const outlook = graph();
  const large = file(WHOLE_UNDER + PIECE + 1, 'large.pdf');
  await createGraphProvider(account, outlook.access).begin(newEmail([file(WHOLE_UNDER - 1, 'small.pdf'), large]));
  const paths = outlook.asked.map(({ method, address }) => `${method} ${address.replace('https://graph.microsoft.com/v1.0', '').split('?')[0]}`);
  assert.deepEqual(paths, [
    'POST /me/messages',
    'POST /me/messages/draft-1/attachments',
    'POST /me/messages/draft-1/attachments/createUploadSession',
    'PUT https://outlook.office.example/upload/1',
    'PUT https://outlook.office.example/upload/1',
    'POST /me/messages/draft-1/send',
  ]);
  assert.deepEqual(JSON.parse(outlook.asked[2]!.body.toString()), { AttachmentItem: { attachmentType: 'file', name: 'large.pdf', size: large.content.length, contentType: 'application/pdf' } });
  const [first, second] = outlook.asked.slice(3, 5) as [Asked, Asked];
  assert.deepEqual(first.headers, { 'content-type': 'application/octet-stream', 'content-length': String(PIECE), 'content-range': `bytes 0-${PIECE - 1}/${large.content.length}` });
  assert.equal(second.headers['content-range'], `bytes ${PIECE}-${large.content.length - 1}/${large.content.length}`);
  assert.equal(first.body.length + second.body.length, large.content.length);
});

test('a draft Graph could not complete is taken out of the mailbox again, and the failure says its kind and nothing of the mail', async () => {
  const outlook = graph('/attachments');
  const failed = await createGraphProvider(account, outlook.access).send(reply([file(10)])).catch((e: Error & { status?: number }) => e);
  assert.ok(failed instanceof Error && failed.status === 413 && !/plan|fournil/.test(failed.message));
  assert.equal(`${outlook.asked.at(-1)!.method} ${outlook.asked.at(-1)!.address}`, 'DELETE https://graph.microsoft.com/v1.0/me/messages/draft-1');
});

test('a message a mailbox refused for its size says so; any other refusal says that the mailbox did not send it', () => {
  const cases: [string, Record<string, unknown>, string][] = [
    ['a mail server: 552', { responseCode: 552, command: 'DATA' }, 'files.refusedAsTooLarge'],
    ['a host: 413', { status: 413 }, 'files.refusedAsTooLarge'],
    ['a mail server that refuses a recipient', { responseCode: 550 }, 'reply.notDelivered'],
    ['a host that fails', { status: 503 }, 'reply.notDelivered'],
    ['nothing known of it', {}, 'reply.notDelivered'],
  ];
  for (const [name, kind, expected] of cases) assert.equal(whyNotDelivered('reply.notDelivered', kind), expected, name);
});
