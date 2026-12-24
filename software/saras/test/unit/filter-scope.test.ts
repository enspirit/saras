// The member's own filters, carried from board to board (web/pages/filter-scope.ts, decision 0118): what of a filter shown is
// theirs and not the board's, what a board shows with them, and what they become once the member filters a board otherwise.
// Run alone with
//   node --test test/unit/filter-scope.test.ts
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { BoardFilter } from '../../shared/board.ts';
import { overridden, rescoped, scoped } from '../../web/pages/filter-scope.ts';
import type { Scope } from '../../web/pages/filter-scope.ts';
import { sameFilter } from '../../web/pages/process-filter.ts';

const STEP = ['attribute:status'];
const ACME = { attributes: { '7': ['acme'] } } as BoardFilter;

const OVERRIDDEN: [string, BoardFilter, BoardFilter, string[], Scope][] = [
  ['the board as it is: nothing is theirs', ACME, ACME, [], {}],
  ['a board with a filter of its own is not one of theirs', { attributes: { '7': ['acme'] }, lastWord: 'theirs' }, { lastWord: 'theirs', attributes: { '7': ['acme'] } }, [], {}],
  ['a value more', {}, ACME, [], { 'attribute:7': ['acme'] }],
  ['a value of the board taken away', ACME, {}, [], { 'attribute:7': [] }],
  ['a value changed', ACME, { attributes: { '7': ['globex'] } }, [], { 'attribute:7': ['globex'] }],
  ['the mailboxes and whose turn', {}, { mailbox: [2, 1], drafting: true }, [], { mailbox: ['1', '2'], turn: ['drafting'] }],
  ['only what is unread', ACME, { ...ACME, unread: true }, [], { reading: ['unread'] }],
  ['only what is read', ACME, { ...ACME, unread: false }, [], { reading: ['read'] }],
  ['the step of a step is the board', { attributes: { status: ['ours'] } }, { attributes: { status: ['ours'], '7': ['acme'] } }, STEP, { 'attribute:7': ['acme'] }],
];

for (const [name, own, shown, fixed, theirs] of OVERRIDDEN) {
  test(`theirs: ${name}`, () => assert.deepEqual(overridden(own, shown, fixed), theirs));
}

const SCOPED: [string, BoardFilter, Scope, string[], BoardFilter][] = [
  ['no filter of theirs: the board its own', ACME, {}, [], ACME],
  ['a value added to the process', {}, { 'attribute:7': ['acme'] }, [], ACME],
  ['a value of theirs in the place of the board\'s', ACME, { 'attribute:7': ['globex'] }, [], { attributes: { '7': ['globex'] } }],
  ['what they took away, taken away', { ...ACME, lastWord: 'ours' }, { 'attribute:7': [] }, [], { lastWord: 'ours' }],
  ['whose turn and the mailboxes', {}, { turn: ['theirs'], mailbox: ['3'] }, [], { mailbox: [3], lastWord: 'theirs' }],
  ['only what is unread, carried to a board', ACME, { reading: ['unread'] }, [], { ...ACME, unread: true }],
  ['what is read, in the place of what is unread', { unread: true }, { reading: ['read'] }, [], { unread: false }],
  ['unread taken away from a board of what is', { unread: true }, { reading: [] }, [], {}],
  ['a step stays itself', { attributes: { status: ['ours'] } }, { 'attribute:status': ['waiting'], 'attribute:7': ['acme'] }, STEP, { attributes: { status: ['ours'], '7': ['acme'] } }],
];

for (const [name, own, scope, fixed, shown] of SCOPED) {
  test(`shown: ${name}`, () => assert.ok(sameFilter(scoped(own, scope, fixed), shown), JSON.stringify(scoped(own, scope, fixed))));
}

const RESCOPED: [string, Scope, BoardFilter, BoardFilter, string[], Scope][] = [
  ['a first value', {}, {}, ACME, [], { 'attribute:7': ['acme'] }],
  ['taken back to what the board says', { 'attribute:7': ['acme'] }, {}, {}, [], {}],
  ['what the step could not show is kept', { 'attribute:status': ['waiting'] }, { attributes: { status: ['ours'] } }, { attributes: { status: ['ours'] }, lastWord: 'theirs' }, STEP, { 'attribute:status': ['waiting'], turn: ['theirs'] }],
  ['theirs, the same as the board\'s own, is kept', { 'attribute:7': ['acme'] }, ACME, { ...ACME, mailbox: [1] }, [], { 'attribute:7': ['acme'], mailbox: ['1'] }],
  ['a value changed is theirs now', { 'attribute:7': ['acme'] }, {}, { attributes: { '7': ['globex'] } }, [], { 'attribute:7': ['globex'] }],
];

for (const [name, before, own, shown, fixed, after] of RESCOPED) {
  test(`kept: ${name}`, () => assert.deepEqual(rescoped(before, own, shown, fixed), after));
}
