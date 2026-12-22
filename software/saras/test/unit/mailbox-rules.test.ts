// What becomes of the emails in their mailbox (decision 0100): what a case may say, never that they are read (decision 0112);
// what the cases want of a thread, by where it stands, for how long, who began it and its values; what is asked of the
// mailbox for that, which is the difference from what it was last told; and what a mailbox lets saras do.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { binned, forgotten, mayHave, mayStand, noValuesAsked, toTell, toldOnce, wantedBy } from '../../src/domain/rules/computations/mailbox-lines.ts';
import type { InTheMailbox, Standing, Telling } from '../../src/domain/rules/computations/mailbox-lines.ts';
import { lineSpeaking, byDomain, mayBeConditions } from '../../src/domain/rules/computations/sorting-lines.ts';
import type { Line } from '../../src/domain/rules/computations/sorting-lines.ts';
import { archiveAway, mayChange, namesArchiveFolder } from '../../src/domain/mailboxes/computations/changing.ts';
import { authorizationUrl, changesGranted } from '../../src/tooling/mail/oauth.ts';
import { labelsOf } from '../../src/tooling/mail/gmail/change.ts';
import { inTheMailbox } from '../../shared/rule.ts';

const line = (id: number, said: Partial<Line>): Line => ({ id, pattern: null, subject: null, newsletter: false, machine: false, person: false, on: 'in', standingIn: ['closed'], afterDays: null, afterHours: null, effect: 'archive', having: null, mailbox: null, gives: {}, ...said });
const ARCHIVE = line(2, { standingIn: ['closed', 'dropped'] });
const DELETE = line(3, { standingIn: ['sink'], afterDays: 3, newsletter: true, effect: 'delete' });
const ALL = [ARCHIVE, DELETE];
const standing = (status: Standing['status'], said: Partial<Standing> = {}): Standing => ({ status, hours: 0, fromAddr: 'ann@client.example', subject: 'A quote', newsletter: false, values: {}, ...said });

const wanted: [string, Line[], Standing, InTheMailbox][] = [
  ['to sort, nothing', ALL, standing('sort'), { place: null }],
  ['in progress, nothing: no case names it', ALL, standing('ours'), { place: null }],
  ['solved, archived', ALL, standing('closed'), { place: 'archive' }],
  ['a newsletter put away, archived until its days pass', ALL, standing('dropped', { newsletter: true, hours: 2 * 24 }), { place: 'archive' }],
  ['then deleted, which wins over archived', ALL, standing('dropped', { newsletter: true, hours: 3 * 24 }), { place: 'bin' }],
  ['what is no newsletter is never deleted by that case', ALL, standing('dropped', { hours: 30 * 24 }), { place: 'archive' }],
  ['a case of no delay holds as soon as the thread stands there', [line(1, { standingIn: ['active'] })], standing('waiting'), { place: 'archive' }],
  ['a case of hours waits for them', [line(1, { standingIn: ['waiting'], afterHours: 4 })], standing('waiting', { hours: 3 }), { place: null }],
  ['and holds once they passed', [line(1, { standingIn: ['waiting'], afterHours: 4 })], standing('waiting', { hours: 4 }), { place: 'archive' }],
  ['a day is 24 hours', [line(1, { standingIn: ['waiting'], afterDays: 1 })], standing('waiting', { hours: 23 }), { place: null }],
  ['cases of one effect are joined by or', [ARCHIVE, line(4, { standingIn: ['waiting'], afterDays: 30 })], standing('waiting', { hours: 31 * 24 }), { place: 'archive' }],
  ['a case of who began the thread says nothing of another', [line(1, { pattern: '@shop.example' })], standing('closed'), { place: null }],
  ['a case that asks a value holds for a thread that has it', [line(1, { having: { 12: ['1'] } })], standing('closed', { values: { 12: '1' } }), { place: 'archive' }],
  ['and not for one that has another, or none', [line(1, { having: { 12: ['1'] } })], standing('closed', { values: { 12: '2' } }), { place: null }],
  ['a case of another mailbox says nothing', [line(1, { mailbox: 9 })], standing('closed'), { place: null }],
  ['no case, nothing', [], standing('closed'), { place: null }],
];
for (const [what, lines, thread, expected] of wanted) test(`the cases want of a thread: ${what}`, () => assert.deepEqual(wantedBy(lines, 1, thread), expected));

const NOTHING = { archive: false, back: false, trash: false };
const AS_USUAL: Telling = { fresh: false, putsBack: true, archives: true };
const UNTOLD: InTheMailbox = { place: null };
const ARCHIVED: InTheMailbox = { place: 'archive' };
const BIN: InTheMailbox = { place: 'bin' };

const told: [string, InTheMailbox, InTheMailbox, Partial<Telling>, Partial<typeof NOTHING>, InTheMailbox][] = [
  ['what is wanted and was not told is asked', ARCHIVED, UNTOLD, {}, { archive: true }, ARCHIVED],
  ['what was told is not asked again: what a member did there by hand stays', ARCHIVED, ARCHIVED, {}, {}, ARCHIVED],
  ['unless an email joined since, which is told what its thread is', ARCHIVED, ARCHIVED, { fresh: true }, { archive: true }, ARCHIVED],
  ['what saras archived is put back once nothing wants it archived', UNTOLD, ARCHIVED, {}, { back: true }, UNTOLD],
  ['and left where it is when the organisation has it so', UNTOLD, ARCHIVED, { putsBack: false }, {}, ARCHIVED],
  ['what saras did not archive is never put back', UNTOLD, UNTOLD, {}, {}, UNTOLD],
  ['what was archived goes to the bin when deleted is wanted', BIN, ARCHIVED, {}, { trash: true }, BIN],
  ['what is in the bin is never taken out', ARCHIVED, BIN, {}, {}, BIN],
  ['a mailbox with nowhere to archive is not asked to, and is not told so', ARCHIVED, UNTOLD, { archives: false }, {}, UNTOLD],
];
for (const [what, want, was, telling, tell, now] of told) {
  test(`the mailbox is asked the difference: ${what}`, () => {
    const asked = toTell(want, was, { ...AS_USUAL, ...telling });
    assert.deepEqual([asked, toldOnce(was, asked)], [{ ...NOTHING, ...tell }, now]);
  });
}

const forgetting: [string, InTheMailbox, InTheMailbox, boolean][] = [
  ['in the bin, as is wanted: forgotten in saras', { place: 'bin' }, { place: 'bin' }, true],
  ['wanted in the bin, the mailbox not told so: kept, it may not be changed', { place: 'bin' }, { place: null }, false],
  ['in the bin, no more wanted there: kept, it changed while its mailbox was told', { place: null }, { place: 'bin' }, false],
  ['archived: kept', { place: 'archive' }, { place: 'archive' }, false],
];

for (const [name, want, told, forgets] of forgetting) {
  test(`saras forgets a thread: ${name}`, () => assert.equal(forgotten(want, told), forgets));
}

const landing: [string, string, string[], { messageId: string }[], boolean][] = [
  ['IMAP moved one to its bin, said with brackets', 'imap', ['a@x'], [{ messageId: '<a@x>' }], true],
  ['Outlook moved one to Deleted Items', 'microsoft', ['<a@x>', '<b@x>'], [{ messageId: '<b@x>' }], true],
  ['IMAP with no bin moved none', 'imap', ['<a@x>'], [], false],
  ['what moved is of another thread', 'imap', ['<a@x>'], [{ messageId: '<c@x>' }], false],
  ['Gmail says nothing it moved, and is taken at its word', 'google', ['<a@x>'], [], true],
];

for (const [name, kind, ids, relocated, done] of landing) {
  test(`the mailbox put a thread in its bin: ${name}`, () => assert.equal(binned(kind, ids, relocated), done));
}

const cases: [string, Parameters<typeof mayStand>[0], unknown][] = [
  ['steps and an effect, at any time', { standingIn: ['closed', 'done', 'closed'], effect: 'archive' }, { on: 'in', standingIn: ['closed', 'done'], afterDays: null, afterHours: null, effect: 'archive' }],
  ['with days', { standingIn: ['sink'], afterDays: 3, effect: 'delete' }, { on: 'in', standingIn: ['sink'], afterDays: 3, afterHours: null, effect: 'delete' }],
  ['with hours instead', { standingIn: ['waiting'], afterHours: 4, effect: 'archive' }, { on: 'in', standingIn: ['waiting'], afterDays: null, afterHours: 4, effect: 'archive' }],
  ['no delay said, as null: at any time', { standingIn: ['waiting'], afterDays: null, afterHours: null, effect: 'archive' }, { on: 'in', standingIn: ['waiting'], afterDays: null, afterHours: null, effect: 'archive' }],
  ['days and hours both', { standingIn: ['closed'], afterDays: 1, afterHours: 4, effect: 'archive' }, 'rules.invalidHours'],
  ['no whole hour', { standingIn: ['closed'], afterHours: 0, effect: 'archive' }, 'rules.invalidHours'],
  ['half an hour', { standingIn: ['closed'], afterHours: 0.5, effect: 'archive' }, 'rules.invalidHours'],
  ['more than a week of hours', { standingIn: ['closed'], afterHours: 169, effect: 'archive' }, 'rules.invalidHours'],
  ['no effect', { standingIn: ['closed'] }, 'rules.invalidEffect'],
  ['an effect there is not: nobody writes put back', { standingIn: ['closed'], effect: 'back' }, 'rules.invalidEffect'],
  ['marked read, which a member does in reading (decision 0112)', { standingIn: ['closed'], effect: 'read' }, 'rules.invalidEffect'],
  ['no step', { effect: 'archive' }, 'rules.invalidSteps'],
  ['what is no step', { standingIn: ['spam'], effect: 'archive' }, 'rules.invalidSteps'],
  ['no whole day', { standingIn: ['closed'], afterDays: 0, effect: 'archive' }, 'rules.invalidDays'],
  ['more than a year', { standingIn: ['closed'], afterDays: 366, effect: 'archive' }, 'rules.invalidDays'],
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
  assert.deepEqual([mayBeConditions({ pattern: '@shop.example', effect: 'archive' }).ok, mayBeConditions({ on: 'stay', standingIn: ['closed'], afterDays: 7, effect: 'archive' }).ok, mayBeConditions({ on: 'in', standingIn: ['closed'], effect: 'archive' }).ok], [false, false, true]);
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

test('in Gmail a change takes labels off and gives them: the folder watched to archive, the same again to put back, TRASH to delete', () => {
  const asked = { messageIds: ['<a@x>'], providerIds: ['a'], archive: false, back: false, trash: false, watched: 'INBOX', archiveFolder: null };
  assert.deepEqual(labelsOf({ ...asked, archive: true }), { removeLabelIds: ['INBOX'], addLabelIds: [] });
  assert.deepEqual(labelsOf({ ...asked, back: true, watched: 'Label_7' }), { removeLabelIds: [], addLabelIds: ['Label_7'] });
  assert.deepEqual(labelsOf({ ...asked, trash: true }), { removeLabelIds: ['INBOX'], addLabelIds: ['TRASH'] });
  assert.deepEqual(labelsOf(asked), { removeLabelIds: [], addLabelIds: [] });
});
