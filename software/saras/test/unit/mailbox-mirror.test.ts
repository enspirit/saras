// What a move asks of a mailbox (decision 0091): by the kinds of the two steps and the switches of the mailbox, never a step's name.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { askedOf, asksNothing } from '../../src/domain/sorting/computations/mirror.ts';
import { archiveAway, mayMirror, namesArchiveFolder, switchesGiven } from '../../src/domain/mailboxes/computations/mirror-switches.ts';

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

test('a Gmail mailbox has no switch on yet; the others may', () => {
  assert.equal(mayMirror('google', { ...NONE, read: true }).ok, false);
  assert.equal(mayMirror('google', NONE).ok, true);
  assert.equal(mayMirror('imap', ALL).ok, true);
});

test('an IMAP mailbox that archives or puts back names its archive folder, which is not the one it watches', () => {
  assert.deepEqual([namesArchiveFolder('imap', { ...NONE, archive: true }), namesArchiveFolder('imap', { ...NONE, read: true }), namesArchiveFolder('microsoft', ALL)], [true, false, false]);
  assert.equal(archiveAway('INBOX', 'INBOX').ok, false);
  assert.equal(archiveAway('Archive', 'INBOX').ok, true);
});
