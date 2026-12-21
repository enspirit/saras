// A member finds a rule by the sender it speaks of: a part of its pattern, or an address at the domain it names.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { sought } from '../../web/pages/finding-a-rule.ts';

const cases: [string, string, boolean][] = [
  ['@dimagin.be', 'dimagin', true],
  ['@dimagin.be', 'ann@dimagin.be', true],
  ['@dimagin.be', 'ANN@Dimagin.be ', true],
  ['@dimagin.be', 'ann@other.be', false],
  ['ann@client.example', 'ann@client.example', true],
  ['ann@client.example', 'bob@client.example', false],
  ['no-reply*@client.example', 'no-reply-7@client.example', true],
  ['@dimagin.be', '', false],
];
for (const [pattern, typed, found] of cases) test(`typing "${typed}" ${found ? 'finds' : 'does not find'} the rule on ${pattern}`, () => assert.equal(sought(pattern, typed), found));
