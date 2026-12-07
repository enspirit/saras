// The membership of a person is kept apart from the person, and a session says which
// organisation it acts in: what the two migrations make of a database, the one that gave
// each person the membership `users` said, and the one after which `users` says none.
import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { connectDb } from '../../src/tooling/db.ts';
import type { Db } from '../../src/tooling/db.ts';
import { migrate, statementsOf } from '../../src/tooling/db/migrate.ts';
import { MIGRATIONS } from '../../src/tooling/db/migrations.ts';
import { aMembershipApartFromThePerson } from '../../src/tooling/db/migrations/0009-a-membership-apart-from-the-person.ts';
import { aPersonSaysNoOrganisation } from '../../src/tooling/db/migrations/0011-a-person-says-no-organisation.ts';
import { createClient, join, signUp } from '../support/client.ts';
import { testDatabase } from '../support/database.ts';
import { startStack } from '../support/stack.ts';
import type { Stack } from '../support/stack.ts';

const before = MIGRATIONS.slice(0, 8);

/** A database as the version before left it: two organisations, three people, a session each for two of them. */
async function onADatabaseOfTheVersionBefore(body: (db: Db) => Promise<void>): Promise<void> {
  const { db, drop } = await testDatabase(connectDb);
  try {
    await migrate(db, before);
    await db.run(`INSERT INTO organizations (name) VALUES ('Acme'), ('Other')`);
    await db.run(`INSERT INTO users (org_id, email, password_hash, role) VALUES (1, 'alice@acme.example', 'x', 'admin'), (1, 'bruno@acme.example', 'x', 'user'), (2, 'zoe@other.example', 'x', 'admin')`);
    await db.run(`INSERT INTO sessions (id, user_id, expires_at) VALUES ('of-alice', 1, now() + interval '1 day'), ('of-zoe', 3, now() + interval '1 day')`);
    await migrate(db, [...before, aMembershipApartFromThePerson]);
    await body(db);
  } finally {
    await drop();
  }
}

const memberships = async (db: Db): Promise<string[]> =>
  (await db.query<{ said: string }>(`SELECT user_id || ' in ' || org_id || ' as ' || role AS said FROM memberships ORDER BY user_id, org_id`)).map((m) => m.said);

test('each person has the membership they had, and each session acts in their organisation', () =>
  onADatabaseOfTheVersionBefore(async (db) => {
    assert.deepEqual(await memberships(db), ['1 in 1 as admin', '2 in 1 as user', '3 in 2 as admin']);
    const sessions = await db.query<{ id: string; org_id: number }>('SELECT id, org_id FROM sessions ORDER BY id');
    assert.deepEqual(sessions.map((s) => `${s.id} in ${s.org_id}`), ['of-alice in 1', 'of-zoe in 2']);
  }));

test('what a server of the version before writes of a member is their membership too', () =>
  onADatabaseOfTheVersionBefore(async (db) => {
    // AcceptInvitation, AppointAdministrator and DeleteMember, as that version performs them.
    await db.run(`INSERT INTO users (org_id, email, password_hash, role) VALUES (2, 'dan@other.example', 'x', 'user')`);
    await db.run(`UPDATE users SET role = 'admin' WHERE email = 'bruno@acme.example'`);
    await db.run(`DELETE FROM users WHERE email = 'zoe@other.example'`);
    assert.deepEqual(await memberships(db), ['1 in 1 as admin', '2 in 1 as admin', '4 in 2 as user']);
    // What it changes of a person, and not of their membership, leaves the membership alone.
    await db.run(`UPDATE users SET name = 'Bruno' WHERE email = 'bruno@acme.example'`);
    assert.deepEqual(await memberships(db), ['1 in 1 as admin', '2 in 1 as admin', '4 in 2 as user']);
  }));

test('an organisation that goes takes its memberships and the sessions that act in it', () =>
  onADatabaseOfTheVersionBefore(async (db) => {
    await db.run('DELETE FROM organizations WHERE id = 2');
    assert.deepEqual(await memberships(db), ['1 in 1 as admin', '2 in 1 as user']);
    assert.deepEqual((await db.query<{ id: string }>('SELECT id FROM sessions')).map((s) => s.id), ['of-alice']);
  }));

test('a person says no organisation any more: their memberships are what they were, and a session that named none acts in their oldest', () =>
  onADatabaseOfTheVersionBefore(async (db) => {
    const until = MIGRATIONS.slice(0, MIGRATIONS.indexOf(aPersonSaysNoOrganisation));
    await migrate(db, until);
    // A second membership, and two sessions as a server of that version left them: one that names no organisation, one of nobody's.
    await db.run(`INSERT INTO memberships (user_id, org_id, role) VALUES (2, 2, 'admin')`);
    await db.run(`INSERT INTO sessions (id, user_id, expires_at) VALUES ('of-bruno', 2, now() + interval '1 day')`);
    assert.deepEqual(await migrate(db, [...until, aPersonSaysNoOrganisation]), [aPersonSaysNoOrganisation.id]);
    assert.deepEqual(await memberships(db), ['1 in 1 as admin', '2 in 1 as user', '2 in 2 as admin', '3 in 2 as admin']);
    const sessions = await db.query<{ id: string; org_id: number }>('SELECT id, org_id FROM sessions ORDER BY id');
    assert.deepEqual(sessions.map((s) => `${s.id} in ${s.org_id}`), ['of-alice in 1', 'of-bruno in 1', 'of-zoe in 2']);
    const columns = await db.query<{ column_name: string }>(`SELECT column_name FROM information_schema.columns WHERE table_name = 'users'`);
    assert.deepEqual(columns.map((c) => c.column_name).filter((name) => name === 'org_id' || name === 'role'), []);
    await assert.rejects(db.run(`INSERT INTO sessions (id, user_id, expires_at) VALUES ('of-nowhere', 1, now() + interval '1 day')`), /org_id/);
    await db.run('DELETE FROM organizations WHERE id = 2');
    assert.equal((await db.query('SELECT 1 FROM users')).length, 3, 'the database takes no person with an organisation: the server does');
  }));

test('a migration keeps the semicolons of a body quoted by dollars, and is cut at the others', () => {
  assert.deepEqual(statementsOf('CREATE TABLE a (id INTEGER);\n CREATE FUNCTION f() RETURNS trigger AS $$ BEGIN x; RETURN NEW; END $$ ; DROP TABLE a;'), [
    'CREATE TABLE a (id INTEGER)',
    'CREATE FUNCTION f() RETURNS trigger AS $$ BEGIN x; RETURN NEW; END $$',
    'DROP TABLE a',
  ]);
});

let stack: Stack;
after(() => stack?.stop());
const client = () => createClient(() => stack.url);
const alice = client(); // administrator of Acme
const bruno = client(); // member of Acme
const zoe = client(); // administrator of another organisation

interface Told {
  email: string;
  role: string;
  organization: { name: string };
}

/** What a browser holding this session is told of itself. */
async function toldTo(session: string): Promise<{ status: number; body: Told }> {
  const answer = await fetch(`${stack.url}/api/me`, { headers: { cookie: `sid=${session}` } });
  return { status: answer.status, body: (await answer.json()) as Told };
}

test('a session acts in the organisation the person is a member of, and in no other', async () => {
  stack = await startStack();
  assert.equal((await signUp(alice, 'alice@acme.example', 'Acme')).status, 201);
  assert.equal((await signUp(zoe, 'zoe@other.example', 'Other')).status, 201);
  await join(alice, bruno, 'bruno@acme.example');
  const opened = await stack.db.query<{ said: string }>(`SELECT u.email || ' in ' || o.name AS said FROM sessions s JOIN users u ON u.id = s.user_id JOIN organizations o ON o.id = s.org_id ORDER BY u.id`);
  assert.deepEqual(opened.map((s) => s.said), ['alice@acme.example in Acme', 'zoe@other.example in Other', 'bruno@acme.example in Acme']);
  await stack.db.run(`INSERT INTO sessions (id, token_hash, user_id, org_id, expires_at) SELECT 'row-opened-before', encode(sha256('opened-before'::bytea), 'hex'), u.id, m.org_id, now() + interval '1 day' FROM users u JOIN memberships m ON m.user_id = u.id WHERE u.email = 'bruno@acme.example'`);
  const before = await toldTo('opened-before');
  assert.deepEqual([before.status, before.body.email, before.body.role, before.body.organization.name], [200, 'bruno@acme.example', 'user', 'Acme']);
  // One that names an organisation the person is not a member of is nobody's.
  await stack.db.run(`UPDATE sessions SET org_id = (SELECT id FROM organizations WHERE name = 'Other') WHERE id = 'row-opened-before'`);
  assert.equal((await toldTo('opened-before')).status, 401);
});

test('a role is read from the membership: one given by another server is the member\'s at the next request', async () => {
  assert.equal((await bruno('GET', '/members')).status, 403);
  await stack.db.run(`UPDATE memberships SET role = 'admin' WHERE user_id = (SELECT id FROM users WHERE email = 'bruno@acme.example')`);
  const members = await bruno('GET', '/members');
  assert.equal(members.status, 200);
  assert.deepEqual(members.body.map((m: { email: string; role: string }) => `${m.email} as ${m.role}`), ['alice@acme.example as admin', 'bruno@acme.example as admin']);
  assert.equal((await bruno('GET', '/me')).body.role, 'admin');
  assert.equal((await zoe('GET', '/members')).body.length, 1, 'and nobody is a member of another organisation for it');
});
