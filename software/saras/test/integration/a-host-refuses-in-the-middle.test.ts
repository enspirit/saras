// What a host refuses in the middle of a fetch loses nothing of what it gave (decision 0061): a
// host that says stop is asked nothing more, what was read is kept and counted, and the mark and
// the cursor stand where the reading went. A message it fails to hand over is told, and a folder
// that holds more than a fetch lists of it is told too, rather than fetched for ever.
import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import { mailboxInTurns } from '../support/fetched-in-turns.ts';
import type { Kind, Turn } from '../support/fetched-in-turns.ts';
import { received } from '../support/mail-of-a-host.ts';
import type { Held } from '../support/mail-of-a-host.ts';

type Box = Awaited<ReturnType<typeof mailboxInTurns>>;
const told = ({ result }: Turn): unknown[] => [result.fetched, result.toCome, result.error?.code ?? null];
const many = (prefix: string, count: number, hoursAgo: number, more: Partial<Held> = {}): Held[] =>
  Array.from({ length: count }, (_, i) => received(`${prefix}${String(i + 1).padStart(4, '0')}`, hoursAgo + i / 3600, more));
const kept = async (box: Box, prefix: string): Promise<number> => (await box.received()).filter((subject) => subject.startsWith(prefix)).length;

/** A mailbox of a kind, for the tests of a block, started with what it holds. */
function mailbox(kind: Kind, held: Held[], limit = 50): { box: Box } {
  const context = {} as { box: Box };
  before(async () => {
    context.box = await mailboxInTurns(kind, held, limit);
  });
  after(() => context.box.stop());
  return context;
}

/** A stop while reading what is new ends the fetch: nothing is asked behind. */
async function stoppedWhileReadingWhatIsNew(box: Box, kind: Kind): Promise<void> {
  assert.deepEqual(told(await box.fetch()), [50, 70, null]);
  box.holds(...many('new', 40, 0));
  box.allows(kind === 'google' ? 5 + 30 * 60 : 30);
  await box.later();
  const stopped = await box.fetch();
  assert.deepEqual(told(stopped), [30, 10, 'sync.hostAsksToWait']);
  assert.equal(stopped.host.lists, 1, 'the list of what is new, and none of what is behind');
  assert.equal(await kept(box, 'new'), 30);
}

/** A list refused after emails were kept: they are counted, the mark stands where the reading went, and the rest comes later. */
async function listRefusedAfterEmailsWereKept(box: Box): Promise<void> {
  [box.allows(Infinity), box.allowsLists(1)];
  await box.later();
  const refused = await box.fetch();
  assert.deepEqual(told(refused), [10, 0, 'sync.hostAsksToWait'], 'the ten new emails, kept before the list behind was refused');
  assert.ok((await box.mailbox()).fetch_after!.getTime() > Date.now() + 100_000, 'until the time the host said');
  box.allowsLists(Infinity);
  await box.later();
  assert.deepEqual(told(await box.fetch()), [50, 20, null]);
  await box.later();
  assert.deepEqual(told(await box.fetch()), [20, 0, null]);
  assert.deepEqual([await kept(box, 'new'), await kept(box, 'old')], [40, 120]);
}

/** A message the host fails to hand over is told and passed, and comes when the folder is read from its top again. */
async function messageNotHandedOver(box: Box): Promise<void> {
  box.holds(...many('late', 3, 0));
  box.fails('id-late0002');
  const missing = await box.fetch();
  assert.deepEqual(told(missing), [2, 0, 'sync.someNotRead']);
  assert.equal(missing.result.error!.params.count, 1);
  box.fails();
  assert.deepEqual(told(await box.fetch('top')), [1, 0, null]);
  assert.equal(await kept(box, 'late'), 3);
}

for (const kind of ['google', 'microsoft'] as const) {
  describe(`a mailbox at ${kind} whose host refuses in the middle`, () => {
    const at = mailbox(kind, many('old', 120, 24));
    test('a stop while reading what is new ends the fetch: nothing is asked behind', () => stoppedWhileReadingWhatIsNew(at.box, kind));
    test('a list refused after emails were kept: they are counted, the mark stands where the reading went, and the rest comes later', () => listRefusedAfterEmailsWereKept(at.box));
    test('a message the host fails to hand over is told and passed, and comes when the folder is read from its top again', () => messageNotHandedOver(at.box));
  });
}

describe('a mailbox that fetches only what is unread, and holds more unread emails than a fetch lists', () => {
  const at = mailbox('google', many('unread', 2100, 5), 5000);

  test('the most recent are brought, then it is said too large: nothing waits, and it is not fetched every minute for ever', async () => {
    await at.box.unreadOnly();
    // Four lists of five hundred, the last of each listed again by the next: 1,997 emails.
    assert.deepEqual(told(await at.box.fetch()), [1997, 0, 'sync.folderTooLarge']);
    const over = await at.box.fetch();
    assert.deepEqual(told(over), [0, 0, 'sync.folderTooLarge']);
    assert.deepEqual([(await at.box.behind())[0], (await at.box.mailbox()).fetch_after], [null, null]);
    assert.equal(over.host.lists, 6, 'what is new in the folder watched, four lists behind, and what was sent');
  });
});

describe('a label at Google that more emails enter than a fetch lists from its mark', () => {
  const at = mailbox('google', many('old', 10, 24));

  test('the most recent are brought, from the top, and it is said too large', async () => {
    assert.deepEqual(told(await at.box.fetch()), [10, 0, null]);
    at.box.holds(...many('flood', 2100, 0));
    const over = await at.box.fetch();
    assert.deepEqual([over.result.fetched, over.result.error?.code], [50, 'sync.folderTooLarge']);
    assert.equal((await at.box.received())[0], 'flood0001', 'the most recent first');
  });
});
