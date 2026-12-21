// The demos in one language (scripts/demo/demos.ts: demo-en, demo-fr) are there to show somebody that where
// a thread stands and who wrote last in it are two things. This holds what they promise to show, and
// that the French one tells the conversations of the English one, so that one is not rewritten alone.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { US } from '../../scripts/demo/conversation.ts';
import type { Conversation } from '../../scripts/demo/conversation.ts';
import { DEMOS } from '../../scripts/demo/demos.ts';

const [english, french] = [DEMOS['demo-en']!, DEMOS['demo-fr']!];
const each = [english, french];

/** Who wrote each email of a conversation, in order: U for us, T for them. */
const shapeOf = ({ emails }: Conversation): string => emails.map((turn) => (turn.from === US ? 'U' : 'T')).join('');
/** Where a conversation stands and who wrote last in it: `ours/U` is in our camp, ours last. */
const standOf = (c: Conversation): string => `${c.standing ?? 'sort'}/${shapeOf(c).at(-1)}`;
/** What a conversation is besides its words: its shape, where it stands, what a member said of it, and when each email was written. */
const told = (c: Conversation) => ({ shape: shapeOf(c), standing: c.standing, topic: c.topic, priority: c.priority, hours: c.emails.map((turn) => turn.hoursAgo) });
const asks = ({ emails }: Conversation): boolean => emails.at(-1)!.text.includes('?');

test('the French demo tells the conversations of the English one, one for one', () => {
  assert.deepEqual(french.conversations.map(told), english.conversations.map(told));
  assert.ok(french.conversations.every((c) => c.french) && !english.conversations.some((c) => c.french));
});

test('neither keeps the sample emails of the mailbox, which are in two languages', () => {
  for (const demo of each) assert.equal(demo.samples, undefined);
});

test('a thread stands in every step whoever wrote last', () => {
  const expected = ['sort/T', 'sort/U', 'ours/T', 'ours/U', 'waiting/T', 'waiting/U', 'closed/T', 'closed/U', 'dropped/T', 'dropped/U'];
  for (const { conversations } of each) assert.deepEqual(expected.filter((stand) => !conversations.some((c) => standOf(c) === stand)), []);
});

test('what there is to move while somebody watches: asked a question and still in our camp, and answered by them and still in theirs', () => {
  for (const { conversations } of each) {
    assert.ok(conversations.some((c) => standOf(c) === 'ours/U' && asks(c)), 'ours last with a question, in our camp');
    assert.ok(conversations.some((c) => standOf(c) === 'ours/U' && !asks(c)), 'ours last with a promise, rightly in our camp');
    assert.ok(conversations.some((c) => standOf(c) === 'waiting/T' && c.emails.at(-1)!.hoursAgo < 24), 'theirs last today, still in their camp');
  }
});

test('some conversations are given a topic, a few a priority too, and some nothing: a member sorts the rest', () => {
  for (const { conversations, organisation } of each) {
    const topics = new Set(conversations.map((c) => c.topic).filter(Boolean));
    assert.deepEqual([...topics].sort(), organisation.topic.values.map((_, place) => place + 1));
    assert.ok(conversations.some((c) => c.priority) && conversations.some((c) => c.topic && !c.priority) && conversations.some((c) => !c.topic && !c.priority));
  }
});

test('each can be delivered and fetched: its own subject, emails in the order of time, within the fourteen days the demo fetches, and a reply begun on one of them', () => {
  for (const { conversations, begun } of each) {
    assert.equal(new Set(conversations.map((c) => c.subject)).size, conversations.length);
    assert.ok(conversations.some((c) => c.subject === begun.subject));
    for (const { subject, emails } of conversations) {
      const hours = emails.map((turn) => turn.hoursAgo);
      assert.deepEqual(hours, [...hours].sort((a, b) => b - a), subject);
      assert.ok(hours[0]! < 14 * 24 && hours.at(-1)! > 0 && emails.some((turn) => turn.from !== US), subject);
    }
  }
});
