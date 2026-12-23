// Unit tests of a name said short, on a card and on a chip: a table of cases, and no mock.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { shortAmong } from '../../web/pages/short-name.ts';

test('a name is said by its first word, an address by what stands before its @; whole when another would be said alike', () => {
  const members = ['Claire Martin', 'Sam Keller', 'ines@corp.example'];
  const cases: [said: string, name: string, all: string[], short: string][] = [
    ['a name', 'Claire Martin', members, 'Claire'],
    ['an address', 'ines@corp.example', members, 'ines'],
    ['a name of one word', 'Sam', ['Sam', 'Claire Martin'], 'Sam'],
    ['alone', 'Claire Martin', ['Claire Martin'], 'Claire'],
    ['among none', 'Claire Martin', [], 'Claire'],
    ['two of the same first name', 'Claire Martin', ['Claire Martin', 'Claire Dubois'], 'Claire Martin'],
    ['the other of them', 'Claire Dubois', ['Claire Martin', 'Claire Dubois'], 'Claire Dubois'],
    ['two addresses with the same name', 'ann@club.example', ['ann@corp.example', 'ann@club.example'], 'ann@club.example'],
    ['a name with spaces around', '  Sam Keller ', members, 'Sam'],
    ['a name and an address that differ by their case', 'Claire Martin', ['Claire Martin', 'claire@corp.example'], 'Claire'],
  ];
  for (const [said, name, all, short] of cases) assert.equal(shortAmong(name, all), short, said);
});
