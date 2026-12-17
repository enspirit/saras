// How an email starts on a card: without the greeting that opens it, on one line.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { withoutGreeting } from '../../web/pages/greeting.ts';

test('a card leaves out the greeting an email opens with, and runs its lines together', () => {
  const cases: [string, string][] = [
    ['Bonjour,\n\nOui, volontiers.', 'Oui, volontiers.'],
    ['Hello Daniel,\nWe hold an open\nmorning.', 'We hold an open morning.'],
    ['  Bonjour Madame Marchand,\r\nC’est corrigé.', 'C’est corrigé.'],
    ['Hi!\nSee you.', 'See you.'],
    ['Thanks, corrected. I am still missing the two photos.', 'Thanks, corrected. I am still missing the two photos.'],
    ['Since Monday, the export stops with an error after about a minute,\nevery time.', 'Since Monday, the export stops with an error after about a minute, every time.'],
    ['Bonjour,', 'Bonjour,'],
    ['Bonjour,\n   ', 'Bonjour,'],
    ['', ''],
  ];
  for (const [text, said] of cases) assert.equal(withoutGreeting(text), said, text);
});
