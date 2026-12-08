// What makes two emails one thread: the provider's thread, else the root of References, else
// the email's own Message-ID, else itself (computations/threads.ts). A table of cases, no mock.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { threadKeyOf } from '../../src/domain/emails/computations/threads.ts';

interface Given { providerId: string; messageId: string | null; threadId: string | null; refs: string; inReplyTo: string }

const email: Given = { providerId: 'INBOX:7', messageId: null, threadId: null, refs: '', inReplyTo: '' };

const cases: [string, Partial<Given>, string][] = [
  ['the provider gives a thread, which wins over the headers', { threadId: 'gm-1', messageId: '<a@x>', refs: '<root@x> <b@x>' }, 'p:gm-1'],
  ['a reply names the root of its conversation first', { messageId: '<c@x>', refs: '<root@x> <b@x>' }, 'm:<root@x>'],
  ['a root is its own thread by its Message-ID', { messageId: '<root@x>' }, 'm:<root@x>'],
  ['references spread over lines are read as one list', { refs: '\n <root@x>\r\n <b@x>' }, 'm:<root@x>'],
  ['an email with neither headers nor thread is its own thread', {}, 'e:INBOX:7'],
  ['an empty thread id is no thread id', { threadId: '', messageId: '<a@x>' }, 'm:<a@x>'],
];

for (const [what, given, key] of cases) {
  test(`${what}: ${key}`, () => assert.equal(threadKeyOf({ ...email, ...given }), key));
}
