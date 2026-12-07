// Who gets a mailbox that somebody holds and somebody else connects: the pure decisions, by
// their cases (decision 0032). No server is asked anything here.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isTheMailboxHeld, mayContest, passes, trialOf, uses } from '../../src/domain/mailboxes/computations/contest.ts';
import type { Trial } from '../../src/domain/mailboxes/computations/contest.ts';
import type { Verdict } from '../../src/domain/refusal.ts';
import type { Actor } from '../../src/domain/world.ts';
import { errorKind } from '../../src/tooling/errors.ts';
import { createGmailProvider } from '../../src/tooling/mail/gmail.ts';
import { createGraphProvider } from '../../src/tooling/mail/graph.ts';
import { refreshTokens } from '../../src/tooling/mail/oauth.ts';

const outcome = (verdict: Verdict<unknown>): string => (verdict.ok ? 'ok' : `${verdict.refusal.kind}: ${verdict.refusal.problem.code}`);
const KEPT = 'conflict: mailboxes.alreadyConnected';
const server = (host: string, user: string) => ({ host, port: 993, secure: true, user, pass: 'a-password' });

test('a member may use a mailbox of the organisation they act in, theirs or shared', () => {
  const actor = { member: { id: 7 }, organization: { id: 1 } } as Actor;
  const cases: [number, number, boolean, boolean][] = [
    [1, 7, false, true],
    [1, 8, true, true],
    [1, 8, false, false],
    [2, 7, true, false],
  ];
  for (const [org_id, user_id, shared, expected] of cases) assert.equal(uses(actor, { org_id, user_id, shared }), expected, `${org_id} ${user_id} ${shared}`);
});

test('the very mailbox held: a host says whose it is; servers do when the incoming server and the user are those held', () => {
  const held = server('imap.corp.example', 'me');
  assert.equal(isTheMailboxHeld('google', null, held), true);
  assert.equal(isTheMailboxHeld('microsoft', null, null), true);
  assert.equal(isTheMailboxHeld('imap', server('IMAP.corp.example', 'me'), held), true, 'a host name is the same in capitals');
  assert.equal(isTheMailboxHeld('imap', { ...held, port: 143, secure: false, pass: 'another' }, held), true, 'the port and the password are not what names it');
  assert.equal(isTheMailboxHeld('imap', server('imap.corp.example', 'Me'), held), false, 'a user name is not');
  assert.equal(isTheMailboxHeld('imap', server('imap.elsewhere.example', 'me'), held), false);
  assert.equal(isTheMailboxHeld('imap', server('imap.corp.example', 'me'), null), false, 'what a host gave access to is not reached by servers');
});

test('a mailbox is contested by who may not use it, and was let in to that very mailbox', () => {
  assert.equal(outcome(mayContest(false, true)), 'ok');
  assert.equal(outcome(mayContest(true, true)), KEPT, 'one they may use is renewed');
  assert.equal(outcome(mayContest(false, false)), KEPT, 'an address typed proves nothing');
});

/** What a failure to get in is, by its kind, and what it says of the credentials. */
const TRIALS: [Record<string, unknown> | null, Trial][] = [
  [null, 'work'],
  [{ authenticationFailed: true, responseStatus: 'NO' }, 'refused'],
  [{ authenticationFailed: true, responseStatus: 'NO', serverResponseCode: 'AUTHENTICATIONFAILED' }, 'refused'],
  [{ authenticationFailed: true, responseStatus: 'NO', serverResponseCode: 'EXPIRED' }, 'refused'],
  [{ authenticationFailed: true, responseStatus: 'NO', serverResponseCode: 'UNAVAILABLE' }, 'untried'],
  [{ authenticationFailed: true, responseStatus: 'NO', serverResponseCode: 'PRIVACYREQUIRED' }, 'untried'],
  [{ authenticationFailed: true }, 'untried'],
  [{ authenticationFailed: true, code: 'ETIMEOUT' }, 'untried'],
  [{ code: 'EAUTH', responseCode: 535 }, 'refused'],
  [{ code: 'EAUTH', responseCode: 454 }, 'untried'],
  [{ code: 'EAUTH' }, 'untried'],
  [{ code: 'ECONNREFUSED' }, 'untried'],
  [{ code: 'ETIMEDOUT' }, 'untried'],
  [{ code: 'ESOCKET', responseCode: 535 }, 'untried'],
  [{ code: 'invalid_grant' }, 'refused'],
  [{ code: 'invalid_client' }, 'untried'],
  [{ status: 401 }, 'refused'],
  [{ status: 403 }, 'untried'],
  [{ status: 503 }, 'untried'],
  [{}, 'untried'],
];

test('credentials are refused when who was asked said so of them, for good; anything else leaves them untried', () => {
  for (const [failure, expected] of TRIALS) assert.equal(trialOf(failure), expected, JSON.stringify(failure));
});

test('a mailbox passes when the credentials held are refused, or work while the newcomer is the older', () => {
  const [first, second] = [new Date('2026-01-01T00:00:00Z'), new Date('2026-06-01T00:00:00Z')];
  const cases: [Trial, Date, Date, string][] = [
    ['refused', first, second, 'ok'],
    ['refused', second, first, 'ok'],
    ['refused', first, first, 'ok'],
    ['work', second, first, 'ok'],
    ['work', first, second, KEPT],
    ['work', first, new Date(first), KEPT],
    ['untried', second, first, KEPT],
    ['untried', first, second, KEPT],
  ];
  for (const [trial, holderSince, newcomerSince, expected] of cases) assert.equal(outcome(passes(trial, holderSince, newcomerSince)), expected, `${trial} ${holderSince.getFullYear()}`);
});

const answering = (status: number, body: unknown): typeof fetch => async () => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
/** The kind of what a call failed with; none when it did not fail. */
const kindOf = (called: Promise<unknown>): Promise<Record<string, unknown> | null> => called.then(() => null, errorKind);
const config = { baseUrl: 'https://saras.example', google: { clientId: 'id', clientSecret: 'secret' }, microsoft: { clientId: 'id', clientSecret: 'secret', tenant: 'common' } };

test('a mail host that takes back the access it gave says so in a way that is told apart from the rest', async () => {
  const access = (fetchImpl: typeof fetch) => ({ getAccessToken: async () => 'a-token', fetchImpl });
  const account = { email: 'me@corp.example', display_name: '' };
  assert.equal(trialOf(await kindOf(refreshTokens(config, 'google', 'lasting', answering(400, { error: 'invalid_grant', error_description: 'Token has been expired or revoked.' })))), 'refused');
  assert.equal(trialOf(await kindOf(refreshTokens(config, 'microsoft', 'lasting', answering(401, { error: 'invalid_client' })))), 'untried', 'our own secret refused is not theirs');
  assert.equal(trialOf(await kindOf(refreshTokens(config, 'google', 'lasting', answering(503, 'down')))), 'untried');
  assert.deepEqual(await kindOf(refreshTokens(config, 'google', 'lasting', answering(400, { error: 'me@corp.example is not allowed' }))), {}, 'only a code of the standard is kept as one');
  assert.equal(trialOf(await kindOf(createGmailProvider(account, access(answering(401, {}))).verify())), 'refused');
  assert.equal(trialOf(await kindOf(createGmailProvider(account, access(answering(403, {}))).verify())), 'untried');
  assert.equal(trialOf(await kindOf(createGraphProvider(account, access(answering(401, {}))).verify())), 'refused');
  assert.equal(trialOf(await kindOf(createGraphProvider(account, access(answering(200, { id: 'x' }))).verify())), 'work');
});
