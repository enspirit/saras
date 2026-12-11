// An email arrives that starts a thread and answers something: the mailbox may have sent what it
// answers before, which the mark of its Sent folder has passed. It is asked for by name, in one
// question, and the folder is not read again from its top (decision 0061); but where too many are
// named at once, or its host cannot answer the question: then it is, and nothing is lost.
import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import { mailboxInTurns } from '../support/fetched-in-turns.ts';
import type { Kind, Turn } from '../support/fetched-in-turns.ts';
import { received, sentIn } from '../support/mail-of-a-host.ts';
import type { Held } from '../support/mail-of-a-host.ts';

type Box = Awaited<ReturnType<typeof mailboxInTurns>>;
const told = ({ result }: Turn): unknown[] => [result.fetched, result.toCome, result.error?.code ?? null];
const numbered = (prefix: string, n: number): string => `${prefix}${String(n).padStart(2, '0')}`;

/** What the mailbox wrote first, days ago, among forty messages sent to people saras knows nothing of; and one email received. */
const OURS = Array.from({ length: 22 }, (_, i) => sentIn(numbered('ours', i + 1), `thread-ours-${i + 1}`, 100 + i));
const HELD: Held[] = [received('hello', 5), ...OURS, ...Array.from({ length: 40 }, (_, i) => sentIn(numbered('elsewhere', i + 1), `thread-elsewhere-${i}`, 10 + i))];
/** Their answer to what the mailbox wrote first. */
const answerTo = (n: number): Held => received(numbered('answer', n), 0.1, { thread: `thread-ours-${n}`, inReplyTo: `<${numbered('ours', n)}@corp.example>` });

/** One answer: the message it answers is asked for and joins its thread, and the Sent folder is not read from its top. */
async function oneAnswer(box: Box, kind: Kind): Promise<void> {
  assert.deepEqual(told(await box.fetch()), [1, 0, null]);
  assert.deepEqual(await box.sent(), [], 'nothing the mailbox sent joins a thread yet');
  const whole = await box.wholeAt();
  box.holds(answerTo(1));
  const turn = await box.fetch();
  assert.deepEqual(told(turn), [1, 0, null]);
  assert.deepEqual(await box.sent(), ['ours01']);
  assert.deepEqual(await box.wholeAt(), whole, 'no folder was read again from its top');
  // What arrived and what was sent since their marks, and what the answer names: three lists, and each message read once.
  assert.equal(turn.host.lists, 3);
  if (kind !== 'imap') assert.equal(turn.host.read, 2);
}

/** Twenty-one answers at once name too many: the Sent folder is read from its top, and each of ours joins its thread. */
async function manyAnswers(box: Box): Promise<void> {
  const whole = await box.wholeAt();
  box.holds(...Array.from({ length: 21 }, (_, i) => answerTo(i + 2)));
  assert.deepEqual(told(await box.fetch()), [21, 0, null]);
  assert.equal((await box.sent()).length, 22);
  const [watched, sent] = await box.wholeAt();
  assert.deepEqual([watched === whole[0], sent! > whole[1]!], [true, true], 'the folder of what was sent, and it alone');
}

for (const kind of ['imap', 'google', 'microsoft'] as const) {
  describe(`what a mailbox ${kind === 'imap' ? 'reached by its servers' : `at ${kind}`} sent is asked for by what arrives`, () => {
    const at = {} as { box: Box };
    before(async () => {
      at.box = await mailboxInTurns(kind, HELD);
    });
    after(() => at.box.stop());
    test('an answer to what the mailbox wrote first: that message is asked for by name, and joins the thread', () => oneAnswer(at.box, kind));
    test('more answers at once than are asked for by name: what was sent is read again from its top', () => manyAnswers(at.box));
  });
}
