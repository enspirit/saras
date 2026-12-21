// The demo is there to look at a thread of every shape (scripts/demo/conversations.ts). This holds
// what it promises to show, so that a conversation rewritten does not quietly take a shape away.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { US } from '../../scripts/demo/conversation.ts';
import type { Conversation } from '../../scripts/demo/conversation.ts';
import { CONVERSATIONS } from '../../scripts/demo/conversations.ts';

/** Who wrote each email of a conversation, in order: U for us, T for them. */
const shapeOf = ({ emails }: Conversation): string => emails.map((turn) => (turn.from === US ? 'U' : 'T')).join('');
const shapes = CONVERSATIONS.map(shapeOf);
/** Where a conversation stands and who wrote last in it: `ours/U` is in our camp, ours last. */
const stands = new Set(CONVERSATIONS.map((c) => `${c.standing ?? 'sort'}/${shapeOf(c).at(-1)}`));
/** How many people write in a conversation, besides us. */
const writers = (c: Conversation): number => new Set(c.emails.filter((turn) => turn.from !== US).map((turn) => turn.from.address)).size;

test('threads of two and three emails, started by them and by us', () => {
  for (const shape of ['TU', 'UT', 'TT', 'TUT', 'UTU', 'UUT']) assert.ok(shapes.includes(shape), shape);
});

test('threads of four, seven and ten emails, each side answering in turn', () => {
  const inTurn = shapes.filter((shape) => !/TT|UU/.test(shape)).map((shape) => shape.length);
  for (const size of [4, 7, 10]) assert.ok(inTurn.includes(size), `${size} emails`);
});

test('threads answered in no order: a side writes two or three emails before the other answers', () => {
  const uneven = shapes.filter((shape) => /TT/.test(shape) && /UU/.test(shape));
  assert.ok(uneven.length >= 2 && uneven.some((shape) => /TTT|UUU/.test(shape)), uneven.join(' '));
});

test('threads between several parties: with us writing among them, and with us only in copy', () => {
  const crowds = CONVERSATIONS.filter((c) => writers(c) >= 3);
  assert.ok(crowds.some((c) => shapeOf(c).includes('U')), 'us among them');
  assert.ok(crowds.some((c) => !shapeOf(c).includes('U') && c.emails.every((turn) => turn.cc?.includes(US))), 'us in copy only');
});

/** An email that fills more than a screen of the reading pane. */
const LONG_EMAIL = 1500;
/** Where the long emails of the conversations of some sizes are: `first`, `inside` or `last`, and `only` in a thread of one. */
function longEmailsIn(sized: (emails: number) => boolean): Set<string> {
  const places = CONVERSATIONS.filter((c) => sized(c.emails.length)).flatMap(({ emails }) =>
    emails.map((turn, place) => (turn.text.length < LONG_EMAIL ? '' : emails.length === 1 ? 'only' : place === 0 ? 'first' : place === emails.length - 1 ? 'last' : 'inside')));
  return new Set(places.filter(Boolean));
}

test('long emails, in short threads and in long ones, inside a thread and last of it, theirs and ours', () => {
  assert.deepEqual([...longEmailsIn((emails) => emails <= 3)].sort(), ['inside', 'last', 'only']);
  assert.deepEqual([...longEmailsIn((emails) => emails >= 7)].sort(), ['inside', 'last']);
  const writers = new Set(CONVERSATIONS.flatMap((c) => c.emails).filter((turn) => turn.text.length >= LONG_EMAIL).map((turn) => (turn.from === US ? 'U' : 'T')));
  assert.equal(writers.size, 2);
});

test('a thread stands in every step whoever wrote last: answering and saying whose turn it is are two things', () => {
  const expected = ['sort/T', 'sort/U', 'ours/T', 'ours/U', 'waiting/T', 'waiting/U', 'closed/T', 'closed/U', 'dropped/T', 'dropped/U'];
  assert.deepEqual(expected.filter((stand) => !stands.has(stand)), []);
});

test('each conversation can be delivered and fetched: its own subject, emails in the order of time, within the fourteen days the demo fetches', () => {
  assert.equal(new Set(CONVERSATIONS.map((c) => c.subject)).size, CONVERSATIONS.length);
  for (const { subject, emails } of CONVERSATIONS) {
    const hours = emails.map((turn) => turn.hoursAgo);
    assert.deepEqual(hours, [...hours].sort((a, b) => b - a), subject);
    assert.ok(hours[0]! < 14 * 24 && hours.at(-1)! > 0, subject);
    assert.ok(emails.some((turn) => turn.from !== US), `${subject}: saras keeps no thread nobody wrote to us in`);
  }
});
