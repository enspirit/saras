// The pseudonym of a folder in the logs (tooling/pseudonym.ts, decision 0062): the same for the same folder of a
// mailbox while the key is the same, another for another folder or mailbox or key, and never the name itself.
import assert from 'node:assert/strict';
import test from 'node:test';
import { folderPseudonym, keyPseudonyms } from '../../src/tooling/pseudonym.ts';

test('a folder of a mailbox has one pseudonym, which names it by no word of its name', () => {
  keyPseudonyms('a-secret-of-thirty-two-characters-or-more');
  const one = folderPseudonym(7, 'INBOX');
  assert.equal(one, folderPseudonym(7, 'INBOX'));
  assert.match(one, /^f-[0-9a-f]{8}$/);
  assert.ok(!one.includes('INBOX'));
});

test('another folder, another mailbox, or another key, another pseudonym', () => {
  keyPseudonyms('a-secret-of-thirty-two-characters-or-more');
  const one = folderPseudonym(7, 'INBOX');
  assert.notEqual(one, folderPseudonym(7, 'Sent'));
  assert.notEqual(one, folderPseudonym(8, 'INBOX'));
  keyPseudonyms('another-secret-of-thirty-two-characters');
  assert.notEqual(one, folderPseudonym(7, 'INBOX'));
});
