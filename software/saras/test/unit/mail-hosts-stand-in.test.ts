// The stand-in of the mail hosts: what a stack that must reach neither Google nor Microsoft tells
// the server, where it is then reached, and that it is a place of this machine only.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { loadConfig } from '../../src/tooling/config.ts';
import { atStandIn, isSignInPage, reaching } from '../../src/tooling/mail/hosts.ts';
import { authorizationUrl } from '../../src/tooling/mail/oauth.ts';

const SECRET = { APP_SECRET: 'a-secret-of-thirty-two-characters-or-more' };
const STAND_IN = 'http://127.0.0.1:1190';

test('without a stand-in every address is the host’s own', () => {
  assert.equal(loadConfig(SECRET).mailHostsStandIn, '');
  assert.equal(atStandIn('', 'https://oauth2.googleapis.com/token'), 'https://oauth2.googleapis.com/token');
  assert.equal(reaching(''), fetch, 'and the server reaches other hosts with fetch itself');
});

test('with one, an address of a mail host is the same path there, under the name of the host', () => {
  const CASES: [string, string][] = [
    ['https://accounts.google.com/o/oauth2/v2/auth?state=st', `${STAND_IN}/accounts.google.com/o/oauth2/v2/auth?state=st`],
    ['https://oauth2.googleapis.com/token', `${STAND_IN}/oauth2.googleapis.com/token`],
    ['https://gmail.googleapis.com/gmail/v1/users/me/messages?q=is%3Aunread', `${STAND_IN}/gmail.googleapis.com/gmail/v1/users/me/messages?q=is%3Aunread`],
    ['https://login.microsoftonline.com/common/oauth2/v2.0/token', `${STAND_IN}/login.microsoftonline.com/common/oauth2/v2.0/token`],
    ['https://graph.microsoft.com/v1.0/me?$select=mail', `${STAND_IN}/graph.microsoft.com/v1.0/me?$select=mail`],
  ];
  for (const [address, there] of CASES) assert.equal(atStandIn(STAND_IN, address), there);
});

test('what is no mail host is reached where it is: the language model, a host that looks like one', () => {
  for (const address of ['https://openrouter.ai/api/v1/chat/completions', 'http://llm:8080/api/v1/chat/completions', 'https://accounts.google.com.example/o/oauth2/v2/auth']) {
    assert.equal(atStandIn(STAND_IN, address), address);
  }
});

test('the server reaches the mail hosts at the stand-in, and the member is sent there to sign in', async () => {
  const asked: string[] = [];
  const through = reaching(STAND_IN, async (input) => (asked.push(String(input)), new Response('{}')));
  await through('https://oauth2.googleapis.com/token', { method: 'POST' });
  await through('https://openrouter.ai/api/v1/chat/completions');
  await through(new URL('https://graph.microsoft.com/v1.0/me'));
  assert.deepEqual(asked, [`${STAND_IN}/oauth2.googleapis.com/token`, 'https://openrouter.ai/api/v1/chat/completions', `${STAND_IN}/graph.microsoft.com/v1.0/me`]);
  assert.throws(() => through(new Request('https://gmail.googleapis.com/gmail/v1/users/me/profile')), /would have left for the host itself/, 'what cannot be sent on whole is refused, not let through');
  assert.equal(asked.length, 3);
  const config = { ...loadConfig({ ...SECRET, MAIL_HOSTS_STAND_IN_URL: STAND_IN, GOOGLE_CLIENT_ID: 'gid', GOOGLE_CLIENT_SECRET: 's' }) };
  assert.ok(authorizationUrl(config, 'google', 'st').startsWith(`${STAND_IN}/accounts.google.com/o/oauth2/v2/auth?client_id=gid`));
});

test('a stand-in is an address of this machine, whatever its port, and nothing else: the server refuses to start on another', () => {
  for (const here of ['http://127.0.0.1:1190', 'http://127.0.0.1:1190/', 'http://localhost:7319', 'http://[::1]:1190']) {
    assert.equal(loadConfig({ ...SECRET, MAIL_HOSTS_STAND_IN_URL: here }).mailHostsStandIn, here.replace(/\/$/, ''));
  }
  for (const elsewhere of ['https://accounts.example.org', 'http://mailhost:1190', 'http://10.0.0.5:1190', 'http://127.0.0.1.example.org', 'http://127.0.0.1:1190/google', 'mailhost']) {
    assert.throws(() => loadConfig({ ...SECRET, MAIL_HOSTS_STAND_IN_URL: elsewhere }), /MAIL_HOSTS_STAND_IN_URL/, elsewhere);
  }
});

test('a member is sent to the sign-in page of a mail host, or of its stand-in, and nowhere else', () => {
  const config = loadConfig({ ...SECRET, GOOGLE_CLIENT_ID: 'gid', MICROSOFT_CLIENT_ID: 'mid' });
  for (const kind of ['google', 'microsoft'] as const) {
    assert.ok(isSignInPage('', authorizationUrl(config, kind, 'st')), kind);
    assert.ok(isSignInPage(STAND_IN, authorizationUrl({ ...config, mailHostsStandIn: STAND_IN }, kind, 'st')), `${kind}, at its stand-in`);
  }
  const elsewhere = ['https://evil.example/', '//evil.example/', '/#/mailboxes', '', 'http://accounts.google.com/', 'https://accounts.google.com.evil.example/', 'https://accounts.google.com@evil.example/', 'https://oauth2.googleapis.com/token', `${STAND_IN}/accounts.google.com/o/oauth2/v2/auth`];
  for (const address of elsewhere) assert.equal(isSignInPage('', address), false, address);
  assert.equal(isSignInPage(STAND_IN, 'https://accounts.google.com/o/oauth2/v2/auth'), false, 'with a stand-in, not to the host itself');
});
