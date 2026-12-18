// What becomes of the emails in their mailbox (decision 0100): what a case may say; what the cases want of a thread, by where it
// stands, for how long, who began it and its values; what is asked of the mailbox for that, which is the difference from what it was
// last told; and what a mailbox lets saras do.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mayHave, mayStand, noValuesAsked, toTell, toldOnce, wantedBy } from '../../src/domain/rules/computations/mailbox-lines.ts';
import type { InTheMailbox, Standing, Telling } from '../../src/domain/rules/computations/mailbox-lines.ts';
import { lineSpeaking, byDomain, mayBeConditions } from '../../src/domain/rules/computations/sorting-lines.ts';
import type { Line } from '../../src/domain/rules/computations/sorting-lines.ts';
import { archiveAway, mayChange, namesArchiveFolder } from '../../src/domain/mailboxes/computations/changing.ts';
import { authorizationUrl, changesGranted } from '../../src/tooling/mail/oauth.ts';
import { labelsOf } from '../../src/tooling/mail/gmail/change.ts';
import { inTheMailbox } from '../../shared/rule.ts';

const line = (id: number, said: Partial<Line>): Line => ({ id, pattern: null, subject: null, newsletter: false, on: 'in', standingIn: ['none'], afterDays: null, afterHours: null, effect: 'read', having: null, mailbox: null, gives: {}, ...said });
const READ = line(1, { standingIn: ['active', 'done', 'sink'] });
const ARCHIVE = line(2, { standingIn: ['none', 'ignored'], effect: 'archive' });
const DELETE = line(3, { standingIn: ['sink'], afterDays: 3, newsletter: true, effect: 'delete' });
const ALL = [READ, ARCHIVE, DELETE];
const standing = (status: Standing['status'], said: Partial<Standing> = {}): Standing => ({ status, hours: 0, fromAddr: 'ann@client.example', subject: 'A quote', newsletter: false, values: {}, ...said });

const wanted: [string, Line[], Standing, InTheMailbox][] = [
  ['to sort, nothing', ALL, standing('sort'), { read: false, place: null }],
  ['in progress, read: a step named by its kind', ALL, standing('todo'), { read: true, place: null }],
  ['solved, read and archived: every effect one of whose cases holds', ALL, standing('none'), { read: true, place: 'archive' }],
  ['a newsletter put away, archived until its days pass', ALL, standing('ignored', { newsletter: true, hours: 2 * 24 }), { read: true, place: 'archive' }],
  ['then deleted, which wins over archived', ALL, standing('ignored', { newsletter: true, hours: 3 * 24 }), { read: true, place: 'bin' }],
  ['what is no newsletter is never deleted by that case', ALL, standing('ignored', { hours: 30 * 24 }), { read: true, place: 'archive' }],
  ['a case of no delay holds as soon as the thread stands there', [READ], standing('sent'), { read: true, place: null }],
  ['a case of hours waits for them', [line(1, { standingIn: ['sent'], afterHours: 4 })], standing('sent', { hours: 3 }), { read: false, place: null }],
  ['and holds once they passed', [line(1, { standingIn: ['sent'], afterHours: 4 })], standing('sent', { hours: 4 }), { read: true, place: null }],
  ['a day is 24 hours', [line(1, { standingIn: ['sent'], afterDays: 1 })], standing('sent', { hours: 23 }), { read: false, place: null }],
  ['cases of one effect are joined by or', [ARCHIVE, line(4, { standingIn: ['sent'], afterDays: 30, effect: 'archive' })], standing('sent', { hours: 31 * 24 }), { read: false, place: 'archive' }],
  ['a case of who began the thread says nothing of another', [line(1, { pattern: '@shop.example' })], standing('none'), { read: false, place: null }],
  ['a case that asks a value holds for a thread that has it', [line(1, { having: { 12: ['1'] } })], standing('none', { values: { 12: '1' } }), { read: true, place: null }],
  ['and not for one that has another, or none', [line(1, { having: { 12: ['1'] } })], standing('none', { values: { 12: '2' } }), { read: false, place: null }],
  ['a case of another mailbox says nothing', [line(1, { mailbox: 9 })], standing('none'), { read: false, place: null }],
  ['no case, nothing', [], standing('none'), { read: false, place: null }],
];
for (const [what, lines, thread, expected] of wanted) test(`the cases want of a thread: ${what}`, () => assert.deepEqual(wantedBy(lines, 1, thread), expected));

const NOTHING = { read: false, archive: false, back: false, trash: false };
const AS_USUAL: Telling = { fresh: false, putsBack: true, archives: true };
const UNTOLD: InTheMailbox = { read: false, place: null };

const told: [string, InTheMailbox, InTheMailbox, Partial<Telling>, Partial<typeof NOTHING>, InTheMailbox][] = [
  ['what is wanted and was not told is asked', { read: true, place: 'archive' }, UNTOLD, {}, { read: true, archive: true }, { read: true, place: 'archive' }],
  ['what was told is not asked again: what a member did there by hand stays', { read: true, place: 'archive' }, { read: true, place: 'archive' }, {}, {}, { read: true, place: 'archive' }],
  ['unless an email joined since, which is told what its thread is', { read: true, place: 'archive' }, { read: true, place: 'archive' }, { fresh: true }, { read: true, archive: true }, { read: true, place: 'archive' }],
  ['what saras archived is put back once nothing wants it archived', UNTOLD, { read: true, place: 'archive' }, {}, { back: true }, { read: true, place: null }],
  ['and left where it is when the organisation has it so', UNTOLD, { read: true, place: 'archive' }, { putsBack: false }, {}, { read: true, place: 'archive' }],
  ['what saras did not archive is never put back, and nothing is marked unread', UNTOLD, { read: true, place: null }, {}, {}, { read: true, place: null }],
  ['what was archived goes to the bin when deleted is wanted', { read: false, place: 'bin' }, { read: false, place: 'archive' }, {}, { trash: true }, { read: false, place: 'bin' }],
  ['what is in the bin is never taken out', { read: false, place: 'archive' }, { read: false, place: 'bin' }, {}, {}, { read: false, place: 'bin' }],
  ['a mailbox with nowhere to archive is not asked to, and is not told so', { read: true, place: 'archive' }, UNTOLD, { archives: false }, { read: true }, { read: true, place: null }],
];
for (const [what, want, was, telling, tell, now] of told) {
  test(`the mailbox is asked the difference: ${what}`, () => {
    const asked = toTell(want, was, { ...AS_USUAL, ...telling });
    assert.deepEqual([asked, toldOnce(was, asked)], [{ ...NOTHING, ...tell }, now]);
  });
}

const cases: [string, Parameters<typeof mayStand>[0], unknown][] = [
  ['steps and an effect, at any time', { standingIn: ['none', 'done', 'none'], effect: 'archive' }, { on: 'in', standingIn: ['done', 'none'], afterDays: null, afterHours: null, effect: 'archive' }],
  ['with days', { standingIn: ['sink'], afterDays: 3, effect: 'delete' }, { on: 'in', standingIn: ['sink'], afterDays: 3, afterHours: null, effect: 'delete' }],
  ['with hours instead', { standingIn: ['sent'], afterHours: 4, effect: 'read' }, { on: 'in', standingIn: ['sent'], afterDays: null, afterHours: 4, effect: 'read' }],
  ['no delay said, as null: at any time', { standingIn: ['sent'], afterDays: null, afterHours: null, effect: 'read' }, { on: 'in', standingIn: ['sent'], afterDays: null, afterHours: null, effect: 'read' }],
  ['days and hours both', { standingIn: ['none'], afterDays: 1, afterHours: 4, effect: 'read' }, 'rules.invalidHours'],
  ['no whole hour', { standingIn: ['none'], afterHours: 0, effect: 'read' }, 'rules.invalidHours'],
  ['half an hour', { standingIn: ['none'], afterHours: 0.5, effect: 'read' }, 'rules.invalidHours'],
  ['more than a week of hours', { standingIn: ['none'], afterHours: 169, effect: 'read' }, 'rules.invalidHours'],
  ['no effect', { standingIn: ['none'] }, 'rules.invalidEffect'],
  ['an effect there is not: nobody writes put back', { standingIn: ['none'], effect: 'back' }, 'rules.invalidEffect'],
  ['no step', { effect: 'read' }, 'rules.invalidSteps'],
  ['what is no step', { standingIn: ['spam'], effect: 'read' }, 'rules.invalidSteps'],
  ['no whole day', { standingIn: ['none'], afterDays: 0, effect: 'read' }, 'rules.invalidDays'],
  ['more than a year', { standingIn: ['none'], afterDays: 366, effect: 'read' }, 'rules.invalidDays'],
];
for (const [what, given, expected] of cases) {
  test(`a case says: ${what}`, () => {
    const verdict = mayStand(given);
    assert.deepEqual(verdict.ok ? verdict.value : verdict.refusal.problem.code, expected);
  });
}

const PRIORITY = { key: '12', name: 'Priority', kind: 'choice' as const, system: false, values: [{ key: '1', label: 'High', color: 'red' as const }, { key: '2', label: 'Low', color: 'grey' as const }] };
const STEP = { ...PRIORITY, key: 'status', system: true };

test('a case asks values of the organisation\'s attributes, one at least for each, kept in order; never the step, nor a value there is not', () => {
  assert.deepEqual(mayHave({ 12: ['2', '1'] }, [PRIORITY]), { ok: true, value: { 12: ['1', '2'] } });
  assert.deepEqual([mayHave(undefined, [PRIORITY]), mayHave({}, [PRIORITY])].map((v) => v.ok && v.value), [null, null]);
  assert.deepEqual([mayHave({ 12: [] }, [PRIORITY]).ok, mayHave({ 12: ['9'] }, [PRIORITY]).ok, mayHave({ 13: ['1'] }, [PRIORITY]).ok, mayHave({ status: ['1'] }, [STEP]).ok, mayHave('high', [PRIORITY]).ok], [false, false, false, false, false]);
  assert.deepEqual([noValuesAsked(undefined).ok, noValuesAsked({ 12: ['1'] }).ok], [true, false]);
});

test('only a case names an effect; it is no sorting rule, and sorts no thread that starts', () => {
  assert.deepEqual([mayBeConditions({ pattern: '@shop.example', effect: 'read' }).ok, mayBeConditions({ on: 'stay', standingIn: ['none'], afterDays: 7, effect: 'read' }).ok, mayBeConditions({ on: 'in', standingIn: ['none'], effect: 'read' }).ok], [false, false, true]);
  assert.equal(lineSpeaking(byDomain([line(4, {})]), 1, { fromAddr: 'ann@client.example', subject: 'A quote', newsletter: false, status: 'sort' }), undefined);
  assert.deepEqual([inTheMailbox(line(1, {})), inTheMailbox({ on: 'stay' })], [true, false]);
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

test('in Gmail a change takes labels off and gives them: UNREAD to read, the folder watched to archive, the same again to put back, TRASH to delete', () => {
  const asked = { messageIds: ['<a@x>'], providerIds: ['a'], read: false, archive: false, back: false, trash: false, watched: 'INBOX', archiveFolder: null };
  assert.deepEqual(labelsOf({ ...asked, read: true, archive: true }), { removeLabelIds: ['UNREAD', 'INBOX'], addLabelIds: [] });
  assert.deepEqual(labelsOf({ ...asked, back: true, watched: 'Label_7' }), { removeLabelIds: [], addLabelIds: ['Label_7'] });
  assert.deepEqual(labelsOf({ ...asked, trash: true }), { removeLabelIds: ['INBOX'], addLabelIds: ['TRASH'] });
  assert.deepEqual(labelsOf(asked), { removeLabelIds: [], addLabelIds: [] });
});
