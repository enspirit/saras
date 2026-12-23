// Unit tests of what a card says of the mailbox its conversation is in (decision 0150): a table of cases, and no mock.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mailboxOnCard } from '../../web/pages/mailbox-on-card.ts';

const seen = (...emails: string[]): { email: string }[] => emails.map((email) => ({ email }));
const own = (mailbox: string): { mailbox: string; shared: boolean } => ({ mailbox, shared: false });
const shared = (mailbox: string): { mailbox: string; shared: boolean } => ({ mailbox, shared: true });

test('a card names its mailbox where that tells conversations apart: when the member sees several, shared or their own', () => {
  const cases: [said: string, thread: { mailbox: string; shared: boolean }, mailboxes: { email: string }[], label: string | undefined][] = [
    ['the only mailbox', own('ann@corp.example'), seen('ann@corp.example'), undefined],
    ['the only one, which is shared', shared('contact@corp.example'), seen('contact@corp.example'), undefined],
    ['no mailbox at all', own('ann@corp.example'), [], undefined],
    ['one of two shared ones', shared('contact@corp.example'), seen('contact@corp.example', 'billing@corp.example'), 'contact'],
    ['a member\'s own beside a shared one', own('ann@corp.example'), seen('ann@corp.example', 'contact@corp.example'), 'ann'],
    ['the shared one beside a member\'s own', shared('contact@corp.example'), seen('ann@corp.example', 'contact@corp.example'), 'contact'],
    ['one of three of one member', own('ann@club.example'), seen('ann@corp.example', 'hello@ann.example', 'ann@club.example'), 'ann@club.example'],
    ['another of them, whose name is its own', own('hello@ann.example'), seen('ann@corp.example', 'hello@ann.example', 'ann@club.example'), 'hello'],
  ];
  for (const [said, thread, mailboxes, label] of cases) assert.equal(mailboxOnCard(thread, mailboxes)?.label, label, said);
});

test('it says the whole address where the pointer rests, and whether every member uses it', () => {
  const mailboxes = seen('ann@corp.example', 'contact@corp.example');
  assert.deepEqual(mailboxOnCard(shared('contact@corp.example'), mailboxes), { label: 'contact', title: 'contact@corp.example', shared: true });
  assert.deepEqual(mailboxOnCard(own('ann@corp.example'), mailboxes), { label: 'ann', title: 'ann@corp.example', shared: false });
});
