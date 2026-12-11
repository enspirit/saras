// What the browser reads ahead of the page that will need it (web/ahead.ts): asked once before the
// page, read once by it, and gone with any operation. Decision 0070. Run alone with
//   node --test test/unit/reading-ahead.test.ts
import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { AHEAD_FOR, forgetAhead, heldForNext, readAhead } from '../../web/ahead.ts';
import { forget } from '../../web/kept.ts';
import { operation, run } from '../../web/operation.ts';

/** A reading by a number that counts how often the server is asked, at a clock the test turns. */
function reading() {
  const state = { asked: 0, now: 0, fails: false };
  const ask = async (id: number): Promise<string> => {
    state.asked += 1;
    if (state.fails) throw new Error('refused');
    return `${id}, asked ${state.asked}`;
  };
  return { state, ...readAhead(ask, () => state.now) };
}

beforeEach(forgetAhead);

test('a page reads what was asked ahead of it, and the server is asked once', async () => {
  const { state, ahead, read } = reading();
  void ahead(7);
  assert.equal(await read(7), '7, asked 1');
  assert.equal(state.asked, 1);
});

test('asked ahead twice before the page, the server is asked once', async () => {
  const { state, ahead, read } = reading();
  void ahead(7);
  void ahead(7);
  await read(7);
  assert.equal(state.asked, 1);
});

test('what was asked ahead is read once: the page shown again asks the server', async () => {
  const { ahead, read } = reading();
  void ahead(7);
  assert.deepEqual([await read(7), await read(7)], ['7, asked 1', '7, asked 2']);
});

test('what was asked ahead of one is not the reading of another', async () => {
  const { ahead, read } = reading();
  void ahead(7);
  assert.equal(await read(8), '8, asked 2');
});

test('a page that asked nothing ahead asks the server', async () => {
  const { read } = reading();
  assert.equal(await read(7), '7, asked 1');
});

test('a reading asked ahead answers for a few seconds only', async () => {
  const { state, ahead, read } = reading();
  void ahead(7);
  void ahead(8);
  state.now = AHEAD_FOR - 1;
  assert.equal(await read(7), '7, asked 1');
  state.now = AHEAD_FOR;
  assert.equal(await read(8), '8, asked 3');
});

test('a reading that failed ahead is asked again by the page', async () => {
  const { state, ahead, read } = reading();
  state.fails = true;
  await ahead(7).catch(() => {});
  state.fails = false;
  assert.equal(await read(7), '7, asked 2');
});

const FORGETTING: [string, () => Promise<unknown>][] = [
  ['an operation, whatever it says it changes, forgets what was read ahead', () => run(operation({ name: 'Tried', call: async () => {} }))],
  ['a refused operation forgets it as well', () => run(operation({ name: 'Tried', call: async () => { throw new Error('refused'); } })).catch(() => {})],
  ['forgetting everything forgets it: who is signed in may not be who was', async () => forget('everything')],
];

for (const [title, forgets] of FORGETTING) {
  test(title, async () => {
    const { ahead, read } = reading();
    await ahead(7);
    await forgets();
    assert.equal(await read(7), '7, asked 2');
  });
}

test('what a page holds for the next is given to it, until an operation is run', async () => {
  const board = heldForNext<string>();
  assert.equal(board.get(), null);
  board.set('the board on screen');
  assert.deepEqual([board.get(), board.get()], ['the board on screen', 'the board on screen']);
  await run(operation({ name: 'Tried', call: async () => {} }));
  assert.equal(board.get(), null);
});
