// The mailbox rules (decision 0098): what the move of a thread asks of its mailbox, by the lines it meets, each naming the steps it
// leaves and those it reaches, by key or by kind, and who began the thread; what such a line may say; and what a mailbox lets saras do.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { askedBy, mayAsk, mayHave, mayMove, onlyOfAMove } from '../../src/domain/rules/computations/mailbox-lines.ts';
import type { Moved } from '../../src/domain/rules/computations/mailbox-lines.ts';
import { lineSpeaking, byDomain, mayBeConditions } from '../../src/domain/rules/computations/sorting-lines.ts';
import type { Line } from '../../src/domain/rules/computations/sorting-lines.ts';
import { archiveAway, mayChange, namesArchiveFolder } from '../../src/domain/mailboxes/computations/changing.ts';
import { authorizationUrl, changesGranted } from '../../src/tooling/mail/oauth.ts';
import { labelsOf } from '../../src/tooling/mail/gmail/change.ts';

const line = (id: number, said: Partial<Line>): Line => ({ id, pattern: null, subject: null, newsletter: false, on: 'move', standingIn: null, reaching: null, asks: ['read'], afterDays: null, having: null, mailbox: null, gives: {}, ...said });
const READ = line(1, { standingIn: ['source'], asks: ['read'] });
const ARCHIVE = line(2, { standingIn: ['source', 'active'], reaching: ['done', 'sink'], asks: ['archive'] });
const BACK = line(3, { standingIn: ['done', 'sink'], reaching: ['source', 'active'], asks: ['back'] });
const ALL = [READ, ARCHIVE, BACK];
const moved = (from: string, to: string, said: Partial<Moved> = {}): Moved => ({ from, to, fromAddr: 'ann@client.example', subject: 'A quote', newsletter: false, values: {}, ...said });

const moves: [string, Line[], Moved, string[]][] = [
  ['leaving to sort for our camp, it is marked read', ALL, moved('sort', 'todo'), ['read']],
  ['leaving to sort for Archived, every line it meets asks: read and archived', ALL, moved('sort', 'ignored'), ['read', 'archive']],
  ['from our camp to Solved, archived', ALL, moved('todo', 'none'), ['archive']],
  ['from their camp to our camp, no line speaks of it', ALL, moved('sent', 'todo'), []],
  ['from Solved to Archived, nothing: no line leaves a done step for a sink', ALL, moved('none', 'ignored'), []],
  ['from Archived back to sort, put back', ALL, moved('ignored', 'sort'), ['back']],
  ['a line that names no step speaks of every move', [line(4, { asks: ['read'] })], moved('sent', 'todo'), ['read']],
  ['a line names a step by its key', [line(4, { reaching: ['none'], asks: ['archive'] })], moved('todo', 'ignored'), []],
  ['a line of a sender asks nothing of another', [line(4, { pattern: '@shop.example' })], moved('sort', 'todo'), []],
  ['a line of newsletters asks of a newsletter', [line(4, { newsletter: true, asks: ['archive'] })], moved('sort', 'ignored', { newsletter: true }), ['archive']],
  ['a line that asks a value asks of a thread that has it', [line(4, { having: { 12: ['1', '2'] } })], moved('sort', 'todo', { values: { 12: '2' } }), ['read']],
  ['a line that asks a value asks nothing of a thread that has another, or none', [line(4, { having: { 12: ['1'] } }), line(5, { having: { 13: ['1'] } })], moved('sort', 'todo', { values: { 12: '2' } }), []],
  ['a line of another mailbox asks nothing', [line(4, { mailbox: 9 })], moved('sort', 'todo'), []],
  ['two lines that ask to archive and to put back: archived', [line(4, { asks: ['back'] }), line(5, { asks: ['archive'] })], moved('sort', 'todo'), ['archive']],
  ['a step saras does not know, nothing', ALL, moved('sort', 'spam'), []],
];
for (const [what, lines, move, expected] of moves) test(`a move asks of the mailbox: ${what}`, () => assert.deepEqual(askedBy(lines, 1, move), expected));

test('a line on a move asks something there is, each once, in their order, and not both to archive and to put back', () => {
  assert.deepEqual(mayAsk(['archive', 'read', 'read']), { ok: true, value: ['read', 'archive'] });
  assert.deepEqual([mayAsk([]).ok, mayAsk(undefined).ok, mayAsk(['erase']).ok, mayAsk(['archive', 'back']).ok], [false, false, false, false]);
});

test('a line on a move names the steps it leaves and reaches, or none of either, and needs no other condition', () => {
  assert.deepEqual(mayMove({ asks: ['read'] }), { ok: true, value: { on: 'move', standingIn: null, reaching: null, asks: ['read'], afterDays: null } });
  assert.deepEqual(mayMove({ standingIn: ['sort', 'sort'], reaching: ['sink', 'done'], asks: ['archive'] }), { ok: true, value: { on: 'move', standingIn: ['sort'], reaching: ['done', 'sink'], asks: ['archive'], afterDays: null } });
  assert.deepEqual([mayMove({ standingIn: ['spam'], asks: ['read'] }).ok, mayMove({ reaching: 'none', asks: ['read'] }).ok, mayMove({ reaching: ['none'] }).ok], [false, false, false]);
  assert.equal(mayBeConditions({ on: 'move', asks: ['read'] }).ok, true);
});

const PRIORITY = { key: '12', name: 'Priority', kind: 'choice' as const, system: false, values: [{ key: '1', label: 'High', color: 'red' as const }, { key: '2', label: 'Low', color: 'grey' as const }] };
const STEP = { ...PRIORITY, key: 'status', system: true };

test('a line on a move asks values of the organisation\'s attributes, one at least for each, kept in order; never the step, nor a value there is not', () => {
  assert.deepEqual(mayHave({ 12: ['2', '1'] }, [PRIORITY]), { ok: true, value: { 12: ['1', '2'] } });
  assert.deepEqual([mayHave(undefined, [PRIORITY]), mayHave({}, [PRIORITY])].map((v) => v.ok && v.value), [null, null]);
  assert.deepEqual([mayHave({ 12: [] }, [PRIORITY]).ok, mayHave({ 12: ['9'] }, [PRIORITY]).ok, mayHave({ 13: ['1'] }, [PRIORITY]).ok, mayHave({ status: ['1'] }, [STEP]).ok, mayHave('high', [PRIORITY]).ok], [false, false, false, false, false]);
  assert.deepEqual([onlyOfAMove(undefined).ok, onlyOfAMove({ 12: ['1'] }).ok], [true, false]);
});

test('only a line on a move asks the mailbox, and it sorts no thread that starts', () => {
  assert.deepEqual([mayBeConditions({ pattern: '@shop.example', asks: ['read'] }).ok, mayBeConditions({ on: 'reply', standingIn: ['none'], reaching: ['sort'] }).ok], [false, false]);
  assert.equal(lineSpeaking(byDomain([line(4, {})]), 1, { fromAddr: 'ann@client.example', subject: 'A quote', newsletter: false, status: 'sort' }), undefined);
});

test('saras may change a mailbox as it was said when connected; where it was not, by its kind', () => {
  assert.deepEqual([mayChange({ may_change: true, kind: 'google' }), mayChange({ may_change: null, kind: 'google' }), mayChange({ may_change: null, kind: 'imap' }), mayChange({ may_change: false, kind: 'microsoft' })], [true, false, true, false]);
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

test('only an IMAP mailbox names its archive folder, which is not the one it watches', () => {
  assert.deepEqual([namesArchiveFolder('imap').ok, namesArchiveFolder('microsoft').ok, namesArchiveFolder('google').ok], [true, false, false]);
  assert.equal(archiveAway('INBOX', 'INBOX').ok, false);
  assert.equal(archiveAway('Archive', 'INBOX').ok, true);
});

test('in Gmail a change takes labels off and gives them: UNREAD to read, the folder watched to archive, the same again to put back', () => {
  const asked = { messageIds: ['<a@x>'], read: false, archive: false, back: false, trash: false, watched: 'INBOX', archiveFolder: null };
  assert.deepEqual(labelsOf({ ...asked, read: true, archive: true }), { removeLabelIds: ['UNREAD', 'INBOX'], addLabelIds: [] });
  assert.deepEqual(labelsOf({ ...asked, back: true, watched: 'Label_7' }), { removeLabelIds: [], addLabelIds: ['Label_7'] });
  assert.deepEqual(labelsOf(asked), { removeLabelIds: [], addLabelIds: [] });
});
