// A sorting line on a conversation that starts may speak of an email with a file, and forward it (decision 0154): what a line may say
// of both, which line speaks of an email with a file, and when the email that starts a conversation is forwarded. Tables of cases, no mock.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { LineEvent } from '../../shared/rule.ts';
import { forwardedBy, mayForward } from '../../src/domain/rules/computations/forwarding.ts';
import { byDomain, lineSpeaking, mayBeConditions } from '../../src/domain/rules/computations/sorting-lines.ts';
import type { Line } from '../../src/domain/rules/computations/sorting-lines.ts';

const said: [string, { files?: unknown; forwardTo?: unknown }, LineEvent, string][] = [
  ['nothing of either', {}, 'start', '{"files":false,"forwardTo":null}'],
  ['a file and an address, kept in lower case', { files: true, forwardTo: ' Books@Odoo.example ' }, 'start', '{"files":true,"forwardTo":"books@odoo.example"}'],
  ['an address left blank, which forwards nothing', { forwardTo: '' }, 'start', '{"files":false,"forwardTo":null}'],
  ['what is no address', { forwardTo: 'books' }, 'start', 'rules.invalidForward'],
  ['a file, of someone writing again', { files: true }, 'write', 'rules.forwardAtStartOnly'],
  ['an address, of a stay', { forwardTo: 'books@odoo.example' }, 'stay', 'rules.forwardAtStartOnly'],
];
for (const [what, given, on, expected] of said) {
  test(`a line says ${what}`, () => {
    const verdict = mayForward(given, on);
    assert.equal(verdict.ok ? JSON.stringify(verdict.value) : verdict.refusal.problem.code, expected);
  });
}

test('a line may speak of an email with a file alone, and a file is no condition when it is not true', () => {
  const verdict = mayBeConditions({ files: true });
  assert.equal(verdict.ok && verdict.value.files, true);
  const none = mayBeConditions({ files: false });
  assert.equal(none.ok ? 'kept' : none.refusal.problem.code, 'rules.speaksOfNothing');
});

const line = (id: number, also: Partial<Line>): Line => ({ id, pattern: 'billing@supplier.example', subject: null, newsletter: false, machine: false, person: false, on: 'start', standingIn: null, afterDays: null, afterHours: null, effect: null, having: null, mailbox: null, gives: { status: 'closed' }, ...also });
const invoice = { fromAddr: 'billing@supplier.example', subject: 'Invoice 118', newsletter: false, files: true, status: 'sort' as const };

const speaking: [string, Line[], typeof invoice, number | undefined][] = [
  ['a line of files speaks of an email with a file', [line(1, { files: true })], invoice, 1],
  ['and not of one without', [line(1, { files: true })], { ...invoice, files: false }, undefined],
  ['it speaks before the same line without', [line(1, {}), line(2, { files: true })], invoice, 2],
  ['the line without speaks of an email without a file', [line(1, {}), line(2, { files: true })], { ...invoice, files: false }, 1],
];
for (const [what, lines, facts, expected] of speaking) test(`which line speaks: ${what}`, () => assert.equal(lineSpeaking(byDomain(lines), 7, facts)?.id, expected));

const written = new Date('2026-12-24T09:00:00Z');
const forwarding = { forwardTo: 'books@odoo.example', writtenAt: written, authorId: 3 };
const forwarded: [string, Partial<typeof forwarding> | undefined, string | undefined, string | undefined][] = [
  ['an email dated after the line was written', forwarding, '2026-12-24T10:00:00Z', 'books@odoo.example'],
  ['a few minutes before, which clocks and whole seconds are off by', forwarding, '2026-12-24T08:55:00Z', 'books@odoo.example'],
  ['not one of the day before: the past of a mailbox', forwarding, '2026-12-23T09:00:00Z', undefined],
  ['not by a line that forwards nothing', { ...forwarding, forwardTo: null as never }, '2026-12-24T10:00:00Z', undefined],
  ['not by a line whose writer is gone', { ...forwarding, authorId: null as never }, '2026-12-24T10:00:00Z', undefined],
  ['not when no line speaks', undefined, '2026-12-24T10:00:00Z', undefined],
];
for (const [what, by, arrived, expected] of forwarded) test(`forwarded: ${what}`, () => assert.equal(forwardedBy(by, arrived)?.to, expected));
