// Running an operation: who starts the transaction it changes the state in is the operation's
// policy, and the runner's doing. Operations made for the test, on the real database.
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { operation, run } from '../../src/domain/operation.ts';
import type { Transactable } from '../../src/domain/operation.ts';
import { Refusal } from '../../src/domain/refusal.ts';
import { addMember, addOrganization } from '../../src/domain/access/state/members.ts';
import type { World } from '../../src/domain/world.ts';
import { loadConfig } from '../../src/tooling/config.ts';
import { createVault } from '../../src/tooling/crypto.ts';
import type { Db } from '../../src/tooling/db.ts';
import { testDatabase } from '../support/database.ts';

const SECRET = 'test-secret-test-secret-test-secret-0123';

let db: Db;
let world: Transactable & { db: Db };
let drop: () => Promise<void>;
before(async () => {
  ({ db, drop } = await testDatabase());
  world = { db, vault: createVault(SECRET), config: loadConfig({ APP_SECRET: SECRET }), attempts: new Map() };
});
after(() => drop());

const founded = async (name: string): Promise<number> => (await db.one<{ n: number }>('SELECT count(*)::int AS n FROM organizations WHERE name = $1', [name]))!.n;
const refused = (): Refusal => new Refusal('conflict', 'boards.notFound');

/** Writes, then is refused when told so: by its policy, the default one. */
const found = operation({
  name: 'Found',
  call: async ({ db }, name: string, thenRefused = false): Promise<number> => {
    const id = await addOrganization(db, { name });
    if (thenRefused) throw refused();
    return id;
  },
});

/** Writes in a transaction it takes itself, then is refused. */
const foundInItsOwn = operation({
  name: 'FoundInItsOwn',
  transactionPolicy: 'within_call',
  call: async ({ db }, name: string): Promise<void> => {
    await db.transaction((tx) => addOrganization(tx, { name }));
    throw refused();
  },
});

/** Founds an organisation for a person whose address may be another's already: the database keeps an address once. */
const foundFor = operation({
  name: 'FoundFor',
  call: async ({ db }, name: string, address: string): Promise<number> => {
    const organizationId = await addOrganization(db, { name });
    return addMember(db, { organizationId, address, passwordHash: 'x', role: 'admin', language: 'en', name: '' });
  },
});

test('an operation that says no policy is run in a transaction: before_call', () => {
  assert.equal(found.transactionPolicy, 'before_call');
  assert.equal(found.name, 'Found');
  assert.equal(foundInItsOwn.transactionPolicy, 'within_call');
});

test('what a before_call operation wrote is kept when it returns, and what it returns is told', async () => {
  const id = await run(world, found, 'kept');
  assert.equal(typeof id, 'number');
  assert.equal(await founded('kept'), 1);
});

test('what it wrote before it was refused is taken back, and the refusal is told as it is', async () => {
  await assert.rejects(run(world, found, 'taken back', true), (e) => e instanceof Refusal && e.kind === 'conflict');
  assert.equal(await founded('taken back'), 0);
});

test('two of them at once each have their own transaction: the refusal of one takes nothing back of the other', async () => {
  const [one, other] = await Promise.allSettled([run(world, found, 'side by side', true), run(world, found, 'side by side')]);
  assert.deepEqual([one.status, other.status], ['rejected', 'fulfilled']);
  assert.equal(await founded('side by side'), 1);
});

test('a within_call operation is given no transaction: what it wrote in one of its own stays when it is refused after', async () => {
  // Nothing of the rest of the world is reached by this one.
  await assert.rejects(run(world as World, foundInItsOwn, 'on its own'), Refusal);
  assert.equal(await founded('on its own'), 1);
});

test('what the database keeps once and was kept by another first is a refusal, not a failure, and takes back what the operation wrote', async () => {
  await run(world, foundFor, 'first there', 'same@example.com');
  const second = run(world, foundFor, 'second there', 'same@example.com');
  await assert.rejects(second, (e) => e instanceof Refusal && e.kind === 'conflict' && e.problem.code === 'request.sameMoment');
  assert.deepEqual([await founded('first there'), await founded('second there')], [1, 0]);
});

/** Writes, then is taken back by the database, as one of two who wait for each other is, as many times as told. */
const foundOnceFree = operation({
  name: 'FoundOnceFree',
  call: async ({ db }, name: string, left: { times: number }): Promise<void> => {
    await addOrganization(db, { name });
    if (left.times-- > 0) await db.run(`DO $$ BEGIN RAISE EXCEPTION 'deadlock detected' USING ERRCODE = '40P01'; END $$`);
  },
});

test('an operation the database took back, for it and another waited for each other, is run again, once', async () => {
  await run(world, foundOnceFree, 'after a wait', { times: 1 });
  assert.equal(await founded('after a wait'), 1);
  await assert.rejects(run(world, foundOnceFree, 'never free', { times: 2 }), { code: '40P01' });
  assert.equal(await founded('never free'), 0);
});
