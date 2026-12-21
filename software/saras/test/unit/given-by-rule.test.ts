// What a thread holds once a rule gave it what it gives, and once that is taken back (decisions 0071, 0077): a rule never undoes a
// member's word, and taking back leaves what somebody changed since. A table of cases each, no mock.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Gives } from '../../shared/rule.ts';
import { STARTING, heldOnceGiven, heldOnceTakenBack } from '../../src/domain/rules/computations/given.ts';
import type { Held } from '../../src/domain/rules/computations/given.ts';

const held = (said: Partial<Held>): Held => ({ ...STARTING, ...said });
const BY_RULE = { value: '1', rule: 'sorting' };

const giving: [string, Held, Gives, Held | undefined][] = [
  ['a step moves a thread to sort, and says the rule did', STARTING, { status: 'dropped' }, held({ status: 'dropped', statusRule: 'sorting' })],
  ['a value is given where there is none, the thread left to sort', STARTING, { 12: '1' }, held({ values: { 12: BY_RULE } })],
  ['a step and a value, both', STARTING, { status: 'closed', 12: '1' }, held({ status: 'closed', statusRule: 'sorting', values: { 12: BY_RULE } })],
  ['a value a member gave stays, and so nothing changes', held({ values: { 12: { value: '2' } } }), { 12: '1' }, undefined],
  ['a value a rule gave is given another', held({ values: { 12: { value: '2', rule: 'sorting' } } }), { 12: '1' }, held({ values: { 12: BY_RULE } })],
  ['what the thread has already changes nothing', held({ values: { 12: BY_RULE } }), { 12: '1' }, undefined],
  ['the other values of the thread are kept', held({ values: { 13: { value: '7' } } }), { 12: '1' }, held({ values: { 13: { value: '7' }, 12: BY_RULE } })],
  ['a member\'s value stays beside the step given', held({ values: { 12: { value: '2' } } }), { status: 'dropped', 12: '1' }, held({ status: 'dropped', statusRule: 'sorting', values: { 12: { value: '2' } } })],
];
for (const [what, before, gives, after] of giving) test(`given by a rule: ${what}`, () => assert.deepEqual(heldOnceGiven(before, gives, 'sorting'), after));

const takingBack: [string, Held, Gives, Gives | null, Held | undefined][] = [
  ['a thread the rule moved is to sort again', held({ status: 'dropped', statusRule: 'sorting' }), { status: 'dropped' }, null, STARTING],
  ['a thread a member moved since stays', held({ status: 'ours' }), { status: 'dropped' }, null, undefined],
  ['a thread the rule moved elsewhere since stays', held({ status: 'closed', statusRule: 'sorting' }), { status: 'dropped' }, null, undefined],
  ['a value it gave is taken away when the line gave none before', held({ values: { 12: BY_RULE } }), { 12: '1' }, null, STARTING],
  ['a value it gave is what the line gave before', held({ values: { 12: BY_RULE } }), { 12: '1' }, { 12: '2' }, held({ values: { 12: { value: '2', rule: 'sorting' } } })],
  ['a value a member gave since stays', held({ values: { 12: { value: '1' } } }), { 12: '1' }, null, undefined],
  ['a thread given no step stays where it stands', held({ status: 'dropped', statusRule: 'sorting', values: { 12: BY_RULE } }), { 12: '1' }, null, held({ status: 'dropped', statusRule: 'sorting' })],
];
for (const [what, before, gives, was, after] of takingBack) test(`taken back: ${what}`, () => assert.deepEqual(heldOnceTakenBack(before, gives, was, 'sorting'), after));
