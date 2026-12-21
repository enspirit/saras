// The small decisions of the domain, as pure functions: data in, verdict out.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LOCK_OUT_MS, addressIsFree, isAdministrator, isAnAddress, isLockedOut, mayDeleteMember, mayLeave, mayOpenAccount, namesTheOrganization, mayRemoveAdministratorRole, maySignUp, opensNewWindow, organizationNameFor, roleInvitedAs, signUpIsOpen } from '../../src/domain/access/computations/access.ts';
import { addressGiven, addressesGiven, clipped, languageGiven } from '../../src/domain/given.ts';
import { answersSignIn, connectsAsShared, mayShareMailbox, notLetIn, isRenewedByPassword, isSameMailbox, withNewPassword, folderAmong, manages, mayManage, portGiven, rememberedSignIn, serversGiven, signInRemembered } from '../../src/domain/mailboxes/computations/mailboxes.ts';
import { promptContent } from '../../src/domain/prompts/computations/prompts.ts';
import { modelGiven, writingGiven } from '../../src/domain/settings/computations/settings.ts';
import { mayMoveTo } from '../../src/domain/sorting/computations/sorting.ts';
import type { Verdict } from '../../src/domain/refusal.ts';
import type { Actor } from '../../src/domain/world.ts';
import type { EmailStatus } from '../../src/domain/model/email.ts';

const outcome = (verdict: Verdict<unknown>): string => (verdict.ok ? 'ok' : `${verdict.refusal.kind}: ${verdict.refusal.problem.code}`);

test('maintaining the organisation is for its administrators', () => {
  const as = (role: string) => ({ member: {}, membership: { role }, organization: {} }) as Actor;
  assert.equal(outcome(isAdministrator(as('admin'))), 'ok');
  assert.equal(outcome(isAdministrator(as('user'))), 'forbidden: auth.adminOnly');
});

test('a member moves an email to any step of the workflow: nothing forbids a move, only a step that is not one', () => {
  const cases: [string, string][] = [
    ['sort', 'ok'],
    ['ours', 'ok'],
    ['waiting', 'ok'],
    ['closed', 'ok'],
    ['dropped', 'ok'],
    ['archived', 'invalid: emails.invalidStatus'],
  ];
  for (const [status, expected] of cases) assert.equal(outcome(mayMoveTo(status)), expected, status);
});

test('a prompt has a name, and a text or instructions; what is given is trimmed and capped', () => {
  const full = promptContent({ name: '  Refusal ', description: ' Declining. ', systemPrompt: ' You decline. ' });
  assert.deepEqual(full.ok && full.value, { name: 'Refusal', description: 'Declining.', systemPrompt: 'You decline.', text: '', affinity: {} });
  assert.equal(outcome(promptContent({ name: 'Refusal', text: 'Dear [first name], no.' })), 'ok', 'a text needs no instructions');
  assert.equal(outcome(promptContent({ name: 'Refusal', systemPrompt: 'You decline.' })), 'ok', 'the description is optional');
  assert.equal(outcome(promptContent({ name: '   ', systemPrompt: 'You decline.' })), 'invalid: prompts.incomplete');
  assert.equal(outcome(promptContent({ name: 'Refusal', systemPrompt: '' })), 'invalid: prompts.incomplete');
  assert.equal(outcome(promptContent({ name: 12, systemPrompt: ['x'] })), 'invalid: prompts.incomplete', 'anything but text counts as nothing');
  const long = promptContent({ name: 'n'.repeat(500), systemPrompt: 's'.repeat(30_000), text: 't'.repeat(30_000) });
  assert.deepEqual(long.ok && [long.value.name.length, long.value.systemPrompt.length, long.value.text.length], [120, 20_000, 20_000]);
});

test('sign-up is open when the operator allows it, or when nobody has an account yet', () => {
  const cases: [boolean, boolean, string][] = [
    [true, false, 'ok'],
    [false, true, 'ok'],
    [true, true, 'ok'],
    [false, false, 'forbidden: auth.signupClosed'],
  ];
  for (const [allowed, empty, expected] of cases) assert.equal(outcome(maySignUp(signUpIsOpen(allowed, empty))), expected);
});

test('an account needs an address and a password of ten characters or more, and an address nobody has', () => {
  assert.equal(outcome(mayOpenAccount('alex@acme.example', 'a-good-password')), 'ok');
  assert.equal(outcome(mayOpenAccount('alex', 'a-good-password')), 'invalid: auth.invalidEmail');
  assert.equal(outcome(mayOpenAccount('alex@acme.example', 'too-short')), 'invalid: auth.passwordTooShort');
  assert.equal(outcome(mayOpenAccount('alex@acme.example', 1234567890)), 'invalid: auth.passwordTooShort', 'a password is text');
  assert.equal(outcome(mayOpenAccount('alex', 'short')), 'invalid: auth.invalidEmail', 'the address is judged first');
  assert.equal(outcome(isAnAddress('alex@acme.example')), 'ok');
  assert.equal(outcome(isAnAddress('')), 'invalid: auth.invalidEmail');
  assert.equal(outcome(addressIsFree(false)), 'ok');
  assert.equal(outcome(addressIsFree(true)), 'conflict: auth.emailTaken');
});

test('an organisation without a name is called after the domain of its creator', () => {
  assert.equal(organizationNameFor('Acme', 'zoe@other.example'), 'Acme');
  assert.equal(organizationNameFor('', 'zoe@other.example'), 'other.example');
  assert.equal(organizationNameFor('', 'zoe'), 'zoe');
});

test('an invitation grants the administrator role only when asked for', () => {
  assert.deepEqual(['admin', 'user', 'owner', undefined].map(roleInvitedAs), ['admin', 'user', 'user', 'user']);
});

test('an organisation keeps one administrator, and nobody deletes themselves', () => {
  assert.equal(outcome(mayRemoveAdministratorRole('admin', 2)), 'ok');
  assert.equal(outcome(mayRemoveAdministratorRole('admin', 1)), 'conflict: members.lastAdmin');
  assert.equal(outcome(mayRemoveAdministratorRole('user', 1)), 'ok', 'a user has no role to lose');
  assert.equal(outcome(mayDeleteMember(2, 1)), 'ok');
  assert.equal(outcome(mayDeleteMember(1, 1)), 'conflict: members.cannotDeleteSelf');
});

test('ten wrong guesses within fifteen minutes lock an origin out; the window then starts again', () => {
  const now = 1_000_000;
  const within = now + 1;
  assert.equal(isLockedOut(undefined, now), false);
  assert.equal(isLockedOut({ count: 9, reset: within }, now), false);
  assert.equal(isLockedOut({ count: 10, reset: within }, now), true);
  assert.equal(isLockedOut({ count: 25, reset: now }, now), false, 'a window that is over no longer counts');
  assert.equal(opensNewWindow(undefined, now), true);
  assert.equal(opensNewWindow({ count: 3, reset: now }, now), true);
  assert.equal(opensNewWindow({ count: 3, reset: within }, now), false);
  assert.equal(LOCK_OUT_MS, 15 * 60_000);
});

test('what a client gives is reduced, never refused', () => {
  assert.equal(clipped('  hello  '), 'hello');
  assert.equal(clipped('abcdef', 3), 'abc');
  assert.deepEqual([clipped(12), clipped(null), clipped({})], ['', '', '']);
  assert.equal(addressGiven('  Alex@Acme.Example '), 'alex@acme.example');
  assert.deepEqual(addressesGiven([' A@b.example ', '', 3, 'c@d.example']), ['a@b.example', 'c@d.example']);
  assert.deepEqual(addressesGiven('a@b.example'), [], 'anything but a list is an empty one');
  assert.deepEqual(['fr', 'en-GB', 'FR', 'français', 42].map(languageGiven), ['fr', 'en-GB', 'en', 'en', 'en']);
});

test('a model is named "provider/model", or not at all', () => {
  assert.deepEqual(modelGiven(' openai/gpt-4o-mini '), { ok: true, value: 'openai/gpt-4o-mini' });
  assert.deepEqual(modelGiven(''), { ok: true, value: null }, 'none: the one above applies');
  assert.equal(outcome(modelGiven('gpt-4o')), 'invalid: settings.invalidModel');
  assert.equal(outcome(modelGiven('open ai/gpt')), 'invalid: settings.invalidModel');
});

test('an organisation chooses when proposals are written', () => {
  assert.deepEqual(['none', 'fetch'].map((w) => outcome(writingGiven(w))), ['ok', 'ok']);
  assert.deepEqual(['send', '', undefined].map((w) => outcome(writingGiven(w))), Array(3).fill('invalid: organization.invalidWriting'), 'nothing sends by itself');
});

const actorWith = (id: number, role: 'admin' | 'user') => ({ member: { id }, membership: { user_id: id, org_id: 1, role }, organization: { id: 1 } }) as Actor;

test('a mailbox is managed by its owner; a shared one, by the administrators', () => {
  const personal = { shared: false, user_id: 7 };
  const shared = { shared: true, user_id: 7 };
  assert.equal(manages(actorWith(7, 'user'), personal), true);
  assert.equal(manages(actorWith(8, 'admin'), personal), false, 'not even an administrator manages someone else\'s own mailbox');
  assert.equal(manages(actorWith(7, 'user'), shared), false, 'sharing it hands it to the administrators');
  assert.equal(manages(actorWith(8, 'admin'), shared), true);
  assert.equal(outcome(mayManage(actorWith(8, 'user'), shared)), 'forbidden: mailboxes.adminOnly');
});

test('only an administrator connects a shared mailbox, or shares one later', () => {
  assert.equal(connectsAsShared(actorWith(1, 'admin'), true), true);
  assert.equal(connectsAsShared(actorWith(1, 'admin'), 'yes'), false);
  assert.equal(connectsAsShared(actorWith(1, 'user'), true), false);
  assert.deepEqual([outcome(mayShareMailbox(actorWith(1, 'admin'))), outcome(mayShareMailbox(actorWith(1, 'user')))], ['ok', 'forbidden: mailboxes.sharedByAdministrators']);
});

test('connecting by servers takes an address, both servers with their ports, and a password', () => {
  const given = { email: ' Alex@Acme.Example ', password: 'secret', imapHost: 'imap.acme.example', imapPort: '993', imapSecure: true, smtpHost: 'smtp.acme.example', smtpPort: 587 };
  const verdict = serversGiven(given);
  assert.ok(verdict.ok);
  assert.equal(verdict.value.email, 'alex@acme.example');
  assert.deepEqual(verdict.value.credentials.imap, { host: 'imap.acme.example', port: 993, secure: true, user: 'alex@acme.example', pass: 'secret' });
  assert.equal(verdict.value.credentials.smtp.secure, false);
  assert.equal(serversGiven({ ...given, username: 'alex' }).ok && 'alex', 'alex');
  assert.equal(outcome(serversGiven({ ...given, email: 'alex' })), 'invalid: auth.invalidEmail');
  assert.equal(outcome(serversGiven({ ...given, smtpHost: '' })), 'invalid: mailboxes.serversRequired');
  assert.equal(outcome(serversGiven({ ...given, imapPort: 70000 })), 'invalid: mailboxes.serversRequired');
  assert.equal(outcome(serversGiven({ ...given, password: '' })), 'invalid: mailboxes.passwordRequired');
  assert.deepEqual([993, '25', 0, -1, 65536, 1.5, 'x'].map(portGiven), [993, 25, 0, 0, 0, 0, 0]);
});

test('the watched folder is one of the mailbox\'s own', () => {
  const folders = [{ id: 'INBOX', name: 'Inbox' }, { id: 'Support', name: 'Support' }];
  assert.deepEqual(folderAmong(folders, 'Support'), { ok: true, value: folders[1] });
  assert.equal(outcome(folderAmong(folders, 'Elsewhere')), 'invalid: mailboxes.unknownFolder');
});

test('a sign-in at the mail host is answered once, for the same host, with our secret', () => {
  const remembered = signInRemembered(rememberedSignIn({ kind: 'google', state: 'abc', shared: true, renews: null }));
  assert.deepEqual(remembered, { kind: 'google', state: 'abc', shared: true, renews: null });
  assert.equal(signInRemembered(rememberedSignIn({ kind: 'google', state: 'abc', shared: false, renews: 12 })).renews, 12);
  assert.equal(outcome(answersSignIn(remembered, 'google', 'abc')), 'ok');
  assert.equal(outcome(answersSignIn(remembered, 'microsoft', 'abc')), 'gone: oauth.expired');
  assert.equal(outcome(answersSignIn(remembered, 'google', 'xyz')), 'gone: oauth.expired');
  assert.equal(outcome(answersSignIn(signInRemembered(null), 'google', '')), 'gone: oauth.expired', 'nothing remembered answers nothing');
});

test('access to a mailbox is renewed, for that very mailbox', () => {
  assert.equal(outcome(isRenewedByPassword({ kind: 'imap' })), 'ok');
  assert.equal(outcome(isRenewedByPassword({ kind: 'google' })), 'invalid: mailboxes.renewAtHost');
  const mailbox = { kind: 'google' as const, email: 'alex@acme.example' };
  assert.equal(outcome(isSameMailbox(mailbox, 'google', 'Alex@Acme.example')), 'ok');
  assert.equal(outcome(isSameMailbox(mailbox, 'google', 'sam@acme.example')), 'conflict: mailboxes.otherMailbox');
  assert.equal(outcome(isSameMailbox(mailbox, 'microsoft', 'alex@acme.example')), 'conflict: mailboxes.otherMailbox');
  const servers = { imap: { host: 'i', port: 993, secure: true, user: 'u', pass: 'old' }, smtp: { host: 's', port: 587, secure: false, user: 'u', pass: 'old' } };
  const renewed = withNewPassword(servers, 'new');
  assert.ok(renewed.ok);
  assert.deepEqual([renewed.value.imap.pass, renewed.value.smtp.pass, renewed.value.imap.host], ['new', 'new', 'i']);
  assert.equal(outcome(withNewPassword(servers, '')), 'invalid: mailboxes.passwordRequired');
});

test('the last administrator does not leave; an organisation is deleted by its name', () => {
  assert.equal(outcome(mayLeave('user', 1)), 'ok');
  assert.equal(outcome(mayLeave('admin', 2)), 'ok');
  assert.equal(outcome(mayLeave('admin', 1)), 'conflict: members.lastAdmin');
  assert.equal(outcome(namesTheOrganization(' acme sa ', 'Acme SA')), 'ok');
  assert.deepEqual(['Acme', '', undefined].map((n) => outcome(namesTheOrganization(n, 'Acme SA'))), Array(3).fill('invalid: organization.nameMismatch'));
});

test('servers that did not let us in: their answer is told; a port that does not start in TLS is told as what to change', () => {
  const answered = notLetIn('Login failed: authentication failure').problem;
  assert.deepEqual([answered.code, answered.params], ['mailboxes.connectionFailed', { detail: 'Login failed: authentication failure' }]);
  // What OpenSSL says of a server that answers in clear, as Node 22 and 24 word it.
  for (const detail of ['C00C8E7219740000:error:0A00010B:SSL routines:tls_validate_record_header:wrong version number:../deps/openssl/openssl/ssl/record/methods/tlsany_meth.c:77:\n', 'write EPROTO 40CF0C07:error:0A00010B:SSL routines:ssl3_get_record:wrong version number']) {
    assert.deepEqual([notLetIn(detail).kind, notLetIn(detail).problem.code, notLetIn(detail).problem.params], ['invalid', 'mailboxes.notDirectTls', {}]);
  }
});
