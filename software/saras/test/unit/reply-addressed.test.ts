// The switch of a reply, Reply or Reply all: what the recipients say of those the email went to,
// and what each word makes of them. Addresses typed by hand are nobody's to touch.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { addressedAs, addressedTo } from '../../web/pages/reply-addressed.ts';

const OTHERS = ['marta@a.example', 'rui@a.example'];

const SAID: [string, string[], string[], string][] = [
  ['to the sender alone, it is a reply', ['dana@w.example'], [], 'one'],
  ['with everyone in copy, it is a reply to all', ['dana@w.example'], ['marta@a.example', 'rui@a.example'], 'all'],
  ['one of them moved to To, it is a reply to all still', ['dana@w.example', 'rui@a.example'], ['marta@a.example'], 'all'],
  ['however an address was typed', ['dana@w.example'], ['Marta@A.example', 'rui@a.example'], 'all'],
  ['with some of them, it is neither', ['dana@w.example'], ['rui@a.example'], ''],
  ['somebody else in copy changes nothing', ['dana@w.example'], ['lea@corp.example'], 'one'],
];

for (const [name, to, cc, said] of SAID) test(`what the switch says: ${name}`, () => assert.equal(addressedTo(OTHERS, { to, cc }), said));

test('what the switch says: an email that went to nobody else is answered to all as it is', () => assert.equal(addressedTo([], { to: ['dana@w.example'], cc: [] }), 'all'));

const MADE: [string, boolean, string[], string[], string[], string[]][] = [
  ['Reply all puts everyone in copy', true, ['dana@w.example'], [], ['dana@w.example'], ['marta@a.example', 'rui@a.example']],
  ['Reply all adds who is missing, after who was typed', true, ['dana@w.example'], ['lea@corp.example', 'rui@a.example'], ['dana@w.example'], ['lea@corp.example', 'rui@a.example', 'marta@a.example']],
  ['Reply all leaves in To who was moved there', true, ['dana@w.example', 'marta@a.example'], [], ['dana@w.example', 'marta@a.example'], ['rui@a.example']],
  ['Reply takes them out of copy', false, ['dana@w.example'], ['marta@a.example', 'rui@a.example'], ['dana@w.example'], []],
  ['Reply takes them out of To too, and keeps who was typed', false, ['dana@w.example', 'Rui@a.example'], ['lea@corp.example', 'marta@a.example'], ['dana@w.example'], ['lea@corp.example']],
];

for (const [name, toAll, to, cc, toMade, ccMade] of MADE) test(`what the switch does: ${name}`, () => assert.deepEqual(addressedAs(toAll, OTHERS, { to, cc }), { to: toMade, cc: ccMade }));
