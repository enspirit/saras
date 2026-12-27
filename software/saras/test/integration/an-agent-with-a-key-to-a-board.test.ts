// An AI agent, with the key to a board a member gave it: what it reads and writes there, what stays shut to it, and what
// closes the door (decisions 0160, 0161). By the API, then by the command-line tool.
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { mkdtemp, readFile, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join as path } from 'node:path';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { MOUNTED } from '../../src/tooling/http/server.ts';
import { startLogging } from '../../src/tooling/log.ts';
import { createClient, join } from '../support/client.ts';
import { connectInbox } from '../support/connected-mailbox.ts';
import { startStack } from '../support/stack.ts';
import type { Stack } from '../support/stack.ts';

const REPORT = ['From: Scanner <scan@security.example>', 'To: me@acme.example', 'Subject: Security report', 'Message-ID: <report@security.example>', 'MIME-Version: 1.0', 'Content-Type: multipart/mixed; boundary="b"', '',
  '--b', 'Content-Type: text/plain; charset=utf-8', '', 'Three findings, see the report.', '--b', 'Content-Type: application/json', 'Content-Disposition: attachment; filename="../findings.json"', '', '{"findings":3}', '--b--', ''];

let stack: Stack;
const client = () => createClient(() => stack.url);
const alice = client(); // administrator
const bruno = client(); // member
const written: string[] = [];
let secret = '';
let key = 0;
let priority = '';
let report = 0;
let email = 0;
let elsewhere = { id: 0, thread: 0 };
let board = { id: 0, name: 'Security', shared: false, mode: 'list', filter: {} as object };

/** What an agent asks, with a key and nothing else. */
async function agent(method: string, at: string, body?: unknown, bearer = secret) {
  const res = await fetch(`${stack.url}/api${at}`, { method, headers: { authorization: `Bearer ${bearer}`, ...(body ? { 'content-type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined });
  const raw = await res.text();
  return { status: res.status, raw, body: /^[{[]/.test(raw) ? JSON.parse(raw) : null };
}
const refused = async (answer: ReturnType<typeof agent>): Promise<unknown[]> => { const { status, body } = await answer; return [status, body.code]; };
const newKey = async (attributes: string[] = []) => alice('POST', '/board-keys', { name: 'Claude Code', board: board.id, days: 30, attributes });

/** An inbox with a report, whose topic a board keeps, and other emails the board does not. */
async function reportOnABoard(): Promise<void> {
  await alice('POST', '/auth/signup', { email: 'alice@acme.example', password: 'un-bon-mot-de-passe', organization: 'Acme' });
  stack.arrives('INBOX', REPORT);
  await connectInbox(alice, stack.imapAccount);
  const topic = (await alice('POST', '/attributes', { name: 'Topic', values: ['Security', 'Other'] })).body.key;
  priority = (await alice('POST', '/attributes', { name: 'Priority', values: ['High', 'Low'] })).body.key;
  const { emails } = (await alice('GET', '/emails?box=sort')).body;
  const { id } = emails.find((e: { subject: string }) => e.subject === 'Security report');
  report = (await alice('GET', `/emails/${id}`)).body.thread;
  elsewhere = (await alice('GET', `/emails/${emails.find((e: { subject: string }) => e.subject !== 'Security report').id}`)).body;
  await alice('PUT', `/emails/${id}/attributes/${topic}`, { value: '1' });
  board = { ...board, filter: { attributes: { [topic]: ['1'] } } };
  const { id: _, ...given } = board;
  board.id = (await alice('POST', '/boards', given)).body.id;
}

before(async () => {
  startLogging('trace', (line) => written.push(line));
  stack = await startStack();
  await reportOnABoard();
});
after(() => stack.stop());

test('no key is made until an administrator allows them', async () => {
  assert.deepEqual([(await newKey()).status, (await newKey()).body.code], [403, 'boardKeys.notAllowed']);
  await join(alice, bruno, 'bruno@acme.example');
  assert.equal((await bruno('PUT', '/organization', { boardKeys: true })).body.code, 'auth.adminOnly');
  assert.equal((await alice('PUT', '/organization', { boardKeys: true })).status, 200);
  const made = await newKey([priority]);
  assert.equal(made.status, 201);
  ({ secret, key: { id: key } } = made.body);
  assert.ok(!(await alice('GET', '/board-keys')).raw.includes(secret), 'what opens is told once');
});

test('the agent lists and reads its board, and nothing of the rest of the inbox', async () => {
  const { threads, counts } = (await agent('GET', '/threads?box=all')).body;
  assert.deepEqual([threads.length, threads[0].id, threads[0].subject, counts.sort], [1, report, 'Security report', 1]);
  const { emails, counts: received } = (await agent('GET', '/emails?box=all')).body;
  assert.deepEqual([emails.length, emails[0].subject, received.sort], [1, 'Security report', 1]);
  email = (await agent('GET', `/threads/${report}`)).body[0].id;
  assert.match((await agent('GET', `/emails/${email}`)).body.bodyText, /Three findings/);
  assert.equal((await agent('GET', `/emails/${email}/attachments/0`)).raw.trim(), '{"findings":3}');
  assert.deepEqual((await agent('GET', '/boards')).body.map((one: { id: number }) => one.id), [board.id]);
  assert.equal((await alice('GET', '/emails?box=sort')).body.emails.find((e: { subject: string }) => e.subject === 'Security report').read, false, 'it stays unread');
  const outside = [404, 'emails.notFound'];
  assert.deepEqual(await refused(agent('GET', `/threads/${elsewhere.thread}`)), outside);
  for (const at of ['', '/html', '/attachments/0']) assert.deepEqual(await refused(agent('GET', `/emails/${elsewhere.id}${at}`)), outside, at);
  assert.deepEqual(await refused(agent('POST', `/emails/${elsewhere.id}/proposals`, { text: 'Hello' })), outside);
  assert.deepEqual(await refused(agent('PUT', `/emails/${elsewhere.id}/attributes/${priority}`, { value: '1' })), outside);
});

/** Every route a key opens. One added here is held above to the board of the key. */
const OPENED = ['delete', 'get', 'post', 'put'].flatMap((method) => ({
  get: ['/attributes', '/board-keys', '/boards', '/emails', '/emails/:id', '/emails/:id/attachments/:index', '/emails/:id/html', '/threads', '/threads/:id'],
  post: ['/emails/:id/proposals'], put: ['/emails/:id/attributes/:key'],
}[method] ?? []).map((at) => `${method} ${at}`));

test('every other route is shut to a key, though its member may do all of it', async () => {
  const asked = MOUNTED.filter(({ needs }) => needs !== 'nothing' && needs !== 'software');
  const opened: string[] = [];
  for (const { method, path: at } of asked) {
    const { status, body } = await agent(method.toUpperCase(), at.replace(/:\w+/g, '999999'), method === 'get' ? undefined : {});
    if (status !== 403 || body.code !== 'auth.notPermitted') opened.push(`${method} ${at}`);
  }
  assert.ok(asked.length > 80);
  assert.deepEqual(opened.sort(), OPENED);
  assert.deepEqual(await refused(agent('GET', '/threads', undefined, 'saras_key_nothing')), [401, 'auth.keyOnly']);
  assert.equal((await alice('PUT', '/settings', {}, { 'content-type': 'application/json', authorization: 'Bearer saras_key_nothing' })).status, 401, 'who asks with a key is not let in by a session beside it');
});

test('the agent proposes, and a member finds the proposal; it never takes the place of what a member writes', async () => {
  const at = `/emails/${email}`;
  const proposed = await agent('POST', `${at}/proposals`, { text: 'Thank you.\n\n<img src=x onerror=alert(1)> We look at it.' });
  assert.deepEqual([proposed.status, proposed.body.model], [201, 'Claude Code']);
  const { proposal } = (await alice('GET', at)).body;
  assert.match(proposal.html, /Thank you\./);
  assert.doesNotMatch(proposal.html, /<img/, 'what it writes is text');
  assert.equal((await alice('POST', `${at}/save-as-draft`, { html: '<p>Mine.</p>', to: ['scan@security.example'] })).status, 200);
  assert.deepEqual(await refused(agent('POST', `${at}/proposals`, { text: 'Again' })), [409, 'reply.draftWaiting']);
  assert.equal(stack.sentFolder().length + stack.outbox.length, 0, 'nothing left');
});

test('it sets what its key says, and nothing else', async () => {
  assert.equal((await agent('PUT', `/emails/${email}/attributes/${priority}`, { value: '1' })).status, 200);
  assert.equal((await alice('GET', `/emails/${email}`)).body.attributes[priority].value, '1');
  assert.deepEqual(await refused(agent('PUT', `/emails/${email}/attributes/status`, { value: 'closed' })), [403, 'boardKeys.notSettable']);
});

test('the command-line tool reads, saves the files, and stops at the board', async () => {
  const folder = await mkdtemp(path(tmpdir(), 'saras-agent-'));
  const run = (...args: string[]): Promise<string> => new Promise((said) =>
    execFile(process.execPath, [fileURLToPath(new URL('../../cli/saras.ts', import.meta.url)), ...args], { cwd: folder, env: { SARAS_URL: stack.url, SARAS_KEY: secret } }, (_error, out, err) => said(out + err)));
  try {
    assert.match(await run('list'), /Security report[\s\S]+1 of 1/);
    assert.match(await run('read', String(report)), /Three findings/);
    await run('files', String(report), 'saved');
    const [saved = ''] = await readdir(path(folder, 'saved'));
    assert.match(saved, /^\d+-1-[^/]*findings\.json$/);
    assert.equal((await readFile(path(folder, 'saved', saved), 'utf8')).trim(), '{"findings":3}');
    assert.match(await run('set', String(report), 'priority', 'low'), /^Set/);
    assert.match(await run('read', String(report)), /Priority: Low/);
    assert.match(await run('set', String(report), 'priority', 'Enormous'), /takes: High, Low, or none/);
    assert.match(await run('board'), /Board: Security[\s\S]+May set Priority: High, Low/);
    assert.match(await run('read', String(elsewhere.thread)), /Email not found/);
  } finally {
    await rm(folder, { recursive: true });
  }
});

test('a board that changes pauses its key until its member confirms it', async () => {
  const wider = { name: board.name, shared: false, mode: 'list', filter: {} };
  assert.equal((await alice('PUT', `/boards/${board.id}`, { ...wider, name: 'Renamed', filter: board.filter })).status, 200);
  assert.equal((await agent('GET', '/boards')).body[0].name, 'Renamed', 'a new name changes nothing of what is read');
  await alice('PUT', `/boards/${board.id}`, wider);
  assert.deepEqual(await refused(agent('GET', '/threads')), [403, 'boardKeys.paused']);
  assert.equal((await bruno('POST', `/board-keys/${key}/confirmation`)).body.code, 'boardKeys.notFound', 'the key of another');
  assert.equal((await alice('POST', `/board-keys/${key}/confirmation`)).body.state, 'open');
  assert.ok((await agent('GET', '/threads?box=all')).body.threads.length > 1);
});

test('administrators close every door at once; a key revoked never opens again', async () => {
  await alice('PUT', '/organization', { boardKeys: false });
  assert.deepEqual(await refused(agent('GET', '/boards')), [403, 'boardKeys.notAllowed']);
  await alice('PUT', '/organization', { boardKeys: true });
  assert.equal((await agent('GET', '/boards')).status, 200);
  assert.equal((await bruno('DELETE', `/board-keys/${key}`)).status, 404);
  assert.equal((await alice('DELETE', `/board-keys/${key}`)).status, 200);
  assert.deepEqual(await refused(agent('GET', '/boards')), [401, 'auth.keyOnly']);
});

test('no log holds the key, nor anything of what was read or written', () => {
  assert.ok(written.length > 0);
  for (const said of [secret, 'Three findings', 'Security report', 'We look at it', 'findings.json']) assert.ok(!written.some((line) => line.includes(said)), said);
});
