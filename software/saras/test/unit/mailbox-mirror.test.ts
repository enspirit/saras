// What a move asks of a mailbox (decision 0091): by the kinds of the two steps and the switches of the mailbox, never a step's name.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { askedOf, asksNothing } from '../../src/domain/sorting/computations/mirror.ts';
import { archiveAway, mayChangeWith, mayMirror, namesArchiveFolder, switchesGiven } from '../../src/domain/mailboxes/computations/mirror-switches.ts';
import type { ImapCredentials } from '../../src/domain/model/mailbox.ts';
import { authorizationUrl, changesGranted } from '../../src/tooling/mail/oauth.ts';
import { labelsOf } from '../../src/tooling/mail/gmail/mirror.ts';

const ALL = { read: true, archive: true, back: true };
const NONE = { read: false, archive: false, back: false };

const moves: [string, string, string, typeof ALL, typeof ALL][] = [
  ['leaving to sort for our camp, it is marked read', 'sort', 'todo', ALL, { read: true, archive: false, back: false }],
  ['leaving to sort for Archived, it is marked read and archived', 'sort', 'ignored', ALL, { read: true, archive: true, back: false }],
  ['from our camp to Solved, it is archived', 'todo', 'none', ALL, { read: false, archive: true, back: false }],
  ['from their camp to our camp, nothing', 'sent', 'todo', ALL, NONE],
  ['from Solved to Archived, nothing: it was out of the inbox already', 'none', 'ignored', ALL, NONE],
  ['from Solved back to our camp, it is put back', 'none', 'todo', ALL, { read: false, archive: false, back: true }],
  ['from Archived back to sort, it is put back', 'ignored', 'sort', ALL, { read: false, archive: false, back: true }],
  ['a switch off asks nothing of what it says', 'sort', 'ignored', { read: false, archive: true, back: true }, { read: false, archive: true, back: false }],
  ['no switch on, nothing', 'sort', 'none', NONE, NONE],
  ['a step it does not know, nothing', 'sort', 'spam', ALL, NONE],
];
for (const [what, from, to, switches, expected] of moves) test(`a move asks of the mailbox: ${what}`, () => assert.deepEqual(askedOf(from, to, switches), expected));

test('a move that asks none of the three asks nothing', () => {
  assert.equal(asksNothing(NONE), true);
  assert.equal(asksNothing({ ...NONE, back: true }), false);
});

test('a switch is on only when it is said to be', () => {
  assert.deepEqual(switchesGiven({ read: true, archive: 'yes', back: 1 }), { read: true, archive: false, back: false });
  assert.deepEqual(switchesGiven({}), NONE);
});

test('a switch is on only where saras may change the mailbox; all off, any mailbox', () => {
  assert.equal(mayMirror(false, { ...NONE, read: true }).ok, false);
  assert.equal(mayMirror(false, NONE).ok, true);
  assert.equal(mayMirror(true, ALL).ok, true);
});

test('a password lets saras change the mailbox; an access a host granted, where the host said so', () => {
  const tokens = { accessToken: 'a', refreshToken: 'r', expiresAt: 0 };
  const password = { imap: { host: 'imap.example', port: 993, secure: true, user: 'u', pass: 'p' } } as unknown as ImapCredentials;
  assert.deepEqual([mayChangeWith(password), mayChangeWith({ ...tokens, changes: true }), mayChangeWith({ ...tokens, changes: false }), mayChangeWith(tokens)], [true, true, false, false]);
});

test('Google is asked to let saras change every mailbox; Microsoft is not asked for Gmail', () => {
  const config = { baseUrl: 'https://saras.example', google: { clientId: 'id', clientSecret: 's' }, microsoft: { clientId: '', clientSecret: '', tenant: 'common' } };
  const scopeOf = (kind: 'google' | 'microsoft'): string => new URL(authorizationUrl(config, kind, 'state')).searchParams.get('scope') ?? '';
  assert.match(scopeOf('google'), /gmail\.readonly .*gmail\.compose .*gmail\.modify/);
  assert.doesNotMatch(scopeOf('microsoft'), /gmail/);
});

test('what was granted says whether saras may change the mailbox: Microsoft always, Google with gmail.modify', () => {
  assert.deepEqual([
    changesGranted('google', 'https://www.googleapis.com/auth/gmail.readonly https://www.googleapis.com/auth/gmail.compose'),
    changesGranted('google', 'https://www.googleapis.com/auth/gmail.readonly https://www.googleapis.com/auth/gmail.modify'),
    changesGranted('google', undefined),
    changesGranted('microsoft', undefined),
  ], [false, true, false, true]);
});

test('an IMAP mailbox that archives or puts back names its archive folder, which is not the one it watches', () => {
  assert.deepEqual([namesArchiveFolder('imap', { ...NONE, archive: true }), namesArchiveFolder('imap', { ...NONE, read: true }), namesArchiveFolder('microsoft', ALL)], [true, false, false]);
  assert.equal(archiveAway('INBOX', 'INBOX').ok, false);
  assert.equal(archiveAway('Archive', 'INBOX').ok, true);
});

test('in Gmail a move takes labels off and gives them: UNREAD to read, the folder watched to archive, the same again to put back', () => {
  const moved = { messageIds: ['<a@x>'], read: false, archive: false, back: false, watched: 'INBOX', archiveFolder: null };
  assert.deepEqual(labelsOf({ ...moved, read: true, archive: true }), { removeLabelIds: ['UNREAD', 'INBOX'], addLabelIds: [] });
  assert.deepEqual(labelsOf({ ...moved, back: true, watched: 'Label_7' }), { removeLabelIds: [], addLabelIds: ['Label_7'] });
  assert.deepEqual(labelsOf(moved), { removeLabelIds: [], addLabelIds: [] });
});
