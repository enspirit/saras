// Boards: named views of emails, defined by a filter on their attributes.
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import type { BoardFilter } from '../../shared/board.ts';
import { boardsArranged, conditionsOf, filterKept, managesBoard, mayShare } from '../../src/domain/boards/computations/boards.ts';
import { RECEIVED } from '../../src/domain/emails/computations/sides.ts';
import type { Verdict } from '../../src/domain/refusal.ts';
import type { Actor } from '../../src/domain/world.ts';
import { boardRead, createClient, join } from '../support/client.ts';
import { connectInbox } from '../support/connected-mailbox.ts';
import { startStack } from '../support/stack.ts';
import type { Stack } from '../support/stack.ts';

const outcome = (verdict: Verdict<unknown>): string => (verdict.ok ? 'ok' : `${verdict.refusal.kind}: ${verdict.refusal.problem.code}`);
const actorWith = (id: number, role: 'admin' | 'user') => ({ member: { id }, membership: { user_id: id, org_id: 1, role }, organization: { id: 1 } }) as Actor;

test('a filter is kept reduced to the attributes we know; what it is otherwise is the type of its input', () => {
  const filter = { mailbox: [3, 4], attributes: { status: ['ours'], 12: ['2'], colour: ['red'] }, drafting: true } as BoardFilter;
  assert.deepEqual(filterKept(filter), { mailbox: [3, 4], attributes: { status: ['ours'], 12: ['2'] }, drafting: true });
  assert.deepEqual(filterKept({ attributes: { colour: ['red'] } } as BoardFilter), {}, 'a condition on no attribute we know says nothing');
  assert.deepEqual(filterKept({ attributes: { 12: ['1'], colour: ['red'] }, lastWord: 'ours' } as BoardFilter), { attributes: { 12: ['1'] }, lastWord: 'ours' });
});

test('only administrators share a board; its owner manages it, administrators when it is shared', () => {
  assert.equal(outcome(mayShare(actorWith(1, 'user'), true)), 'forbidden: boards.sharedByAdministrators');
  assert.deepEqual([outcome(mayShare(actorWith(1, 'user'), false)), outcome(mayShare(actorWith(1, 'admin'), true))], ['ok', 'ok']);
  assert.equal(managesBoard(actorWith(7, 'user'), { shared: false, user_id: 7 }), true);
  assert.equal(managesBoard(actorWith(8, 'admin'), { shared: false, user_id: 7 }), false);
  assert.equal(managesBoard(actorWith(7, 'user'), { shared: true, user_id: 7 }), false);
});

/** The condition on the value of one of the organisation's attributes, its values the third parameter: one of them, or none when `none` is among them. */
const valueIs = (key: string): string => {
  const value = `(t.attributes_json::jsonb -> '${key}' ->> 'value')`;
  return `(${value} = ANY($3) OR (${value} IS NULL AND 'none' = ANY($3)))`;
};

test('each condition of a filter is one condition on the thread of an email, with its own parameter', () => {
  const { sql, params } = conditionsOf({ attributes: { status: ['ours', 'waiting'], 12: ['2'] }, mailbox: [3] }, 3);
  assert.deepEqual(params, [['2'], ['ours', 'waiting'], [3]]);
  assert.deepEqual(sql, [RECEIVED, valueIs('12'), 't.status = ANY($4)', 't.account_id = ANY($5)'], 'before any other, and with no parameter: a board shows what was received');
  assert.deepEqual(conditionsOf({}, 3), { sql: [RECEIVED], params: [] }, 'an empty filter shows every email received');
  // Whatever a filter holds, its values travel as parameters; of the key of an attribute only a number is written.
  const hostile = conditionsOf({ attributes: { "1' OR '1'='1": ["x' OR '1'='1"] } }, 3);
  assert.deepEqual(hostile.sql, [RECEIVED, valueIs('NaN')]);
  assert.deepEqual(hostile.params, [["x' OR '1'='1"]]);
});

test('what a filter kept before decision 0115 says beyond the menu is not read', () => {
  const old = { attributes: { status: ['ours'] }, from: 'claire', keywords: 'promo', received: 7, attachment: true, except: { mailbox: [3] } } as BoardFilter;
  assert.deepEqual(conditionsOf(old, 3), conditionsOf({ attributes: { status: ['ours'] } }, 3));
});

test('who wrote last is a condition on the newest email of the thread, ours or not; whose turn it is takes no parameter', () => {
  const lastIs = (word: 'theirs' | 'ours'): string => conditionsOf({ lastWord: word }, 3).sql[1]!;
  assert.match(lastIs('ours'), /^\(SELECT \(\(y\.sent OR .+ FROM emails y WHERE y\.thread_ref = e\.thread_ref ORDER BY y\.date DESC, y\.id DESC LIMIT 1\) IS TRUE$/);
  assert.equal(lastIs('theirs'), lastIs('ours').replace(/IS TRUE$/, 'IS NOT TRUE'));
  assert.deepEqual(conditionsOf({ lastWord: 'ours' }, 3).params, []);
  assert.deepEqual(conditionsOf({ mailbox: [4], drafting: true }, 3).params, conditionsOf({ mailbox: [4], lastWord: 'theirs' }, 3).params);
});

test('what is unread is a condition on every email of the thread, and takes no parameter', () => {
  const { sql, params } = conditionsOf({ mailbox: [4], unread: true }, 3);
  assert.equal(conditionsOf({ unread: false }, 3).sql[1], `NOT ${sql[2]}`, 'read: none of its emails is unread');
  assert.deepEqual([sql.slice(1), params], [['t.account_id = ANY($3)', 'EXISTS (SELECT 1 FROM emails u WHERE u.thread_ref = e.thread_ref AND NOT u.read)'], [[4]]]);
});

test('boards come in the order given; those not named after, as they were; what one does not see has no place', () => {
  assert.deepEqual(boardsArranged([1, 2, 3], [3, 1, 2]), [3, 1, 2]);
  assert.deepEqual(boardsArranged([1, 2, 3], [3]), [3, 1, 2]);
  assert.deepEqual(boardsArranged([1, 2, 3], [2, 9]), [2, 1, 3]);
  assert.deepEqual(boardsArranged([], [4]), []);
});

let stack: Stack;
before(async () => (stack = await startStack()));
after(() => stack.stop());

const client = () => createClient(() => stack.url);
const alice = client(); // administrator
const bruno = client(); // member
const subjectsOf = async (as: typeof alice, boardId: number): Promise<string[]> => ((await boardRead(as, boardId))?.threads ?? []).map((e: { subject: string }) => e.subject).sort();
let quotes: number;
let topic: string;

test('a member makes a board; it shows the emails its filter keeps, and says how many', async () => {
  assert.equal((await alice('POST', '/auth/signup', { email: 'alice@acme.example', password: 'un-bon-mot-de-passe', organization: 'Acme' })).status, 201);
  await connectInbox(alice, stack.imapAccount);
  assert.equal((await alice('POST', '/boards', { name: ' ', shared: false, mode: 'list', filter: {} })).body.code, 'boards.nameRequired');
  assert.deepEqual((await alice('POST', '/boards', { name: 'Devis', filter: {} })).body.params, { at: '.shared' }, 'a board is given whole, as its type says');
  topic = (await alice('POST', '/attributes', { name: 'Topic', values: ['Sales', 'Planning'] })).body.key;
  const [quote] = (await alice('GET', '/emails?box=sort&search=devis')).body.emails;
  assert.equal((await alice('PUT', `/emails/${quote.id}/attributes/${topic}`, { value: '1' })).status, 200);
  assert.equal((await alice('POST', '/boards', { name: 'Devis', shared: false, mode: 'list', filter: { keywords: 'devis' } })).status, 400, 'a board filters as the menu of the filters does: no words, no sender');
  const made = await alice('POST', '/boards', { name: 'Devis', shared: false, mode: 'list', filter: { attributes: { [topic]: ['1'], status: ['sort'] } } });
  assert.equal(made.status, 201);
  assert.deepEqual([made.body.name, made.body.shared, made.body.canManage, made.body.count, made.body.mode], ['Devis', false, true, 1, 'list']);
  quotes = made.body.id;
  assert.deepEqual(await subjectsOf(alice, quotes), ['Demande de devis pour 20 licences']);
});

test('the conditions combine: where a member put a conversation, its values, its mailbox', async () => {
  const board = async (filter: unknown): Promise<number> => (await alice('POST', '/boards', { name: 'x', shared: false, mode: 'list', filter })).body.count;
  const [newsletter] = (await alice('GET', '/emails?box=sort&search=actus')).body.emails;
  assert.equal((await alice('POST', `/emails/${newsletter.id}/status`, { status: 'closed' })).status, 200);
  assert.equal(await board({}), 4, 'no condition: every email kept from the mailbox, the newsletter marked solved included');
  assert.equal(await board({ attributes: { status: ['closed'] } }), 1, 'the newsletter, which a member marked solved');
  assert.equal(await board({ attributes: { status: ['sort', 'closed'], [topic]: ['1'] } }), 1, 'the quote');
  assert.equal(await board({ attributes: { [topic]: ['2'] } }), 0, 'a value nobody has');
  assert.equal(await board({ attributes: { status: ['waiting', 'dropped'] } }), 0);
  assert.equal(await board({ mailbox: [999] }), 0, 'a mailbox one does not have shows nothing');
});

test('the list counts the threads of each board as the board itself does, with the threads alone; whose turn it is is not counted', async () => {
  const steps = [['sort'], ['closed'], ['sort', 'closed'], ['ours'], ['sort', 'ours', 'closed']];
  for (const status of steps) for (const more of [{}, { lastWord: 'theirs' }]) await alice('POST', '/boards', { name: 'x', shared: false, mode: 'list', filter: { attributes: { status }, ...more } });
  const listed: { id: number; count?: number; filter: { lastWord?: string } }[] = (await alice('GET', '/boards')).body;
  assert.ok(listed.length > 15 && new Set(listed.map((board) => board.count)).size > 3, 'boards of every kind, showing different numbers');
  for (const { id, count, filter } of listed) {
    if (filter.lastWord) assert.equal(count, undefined, `board ${id} says no number`);
    else assert.equal(count, Object.values<number>((await alice('POST', '/boards/process', { filter })).body.counts).reduce((sum, n) => sum + n, 0), `board ${id}`);
  }
});

test('a personal board is its owner\'s alone; an administrator shares one with every member', async () => {
  await join(alice, bruno, 'bruno@acme.example');
  assert.deepEqual((await bruno('GET', '/boards')).body, []);
  assert.equal(await boardRead(bruno, quotes), null);
  assert.equal((await bruno('POST', '/boards', { name: 'À moi', shared: true, mode: 'list', filter: {} })).body.code, 'boards.sharedByAdministrators');
  assert.equal((await alice('PUT', `/boards/${quotes}`, { name: 'Devis', shared: true, mode: 'kanban', filter: { attributes: { [topic]: ['1'] } } })).status, 200);
  const [seen] = (await bruno('GET', '/boards')).body;
  assert.deepEqual([seen.name, seen.shared, seen.canManage, seen.count, seen.mode], ['Devis', true, false, 0, 'kanban'], 'he sees the board, shown the way its definition says, not the emails of a mailbox that is not his');
  assert.deepEqual((await alice('PUT', `/boards/${quotes}`, { name: 'Devis', shared: true, mode: 'grid', filter: {} })).body.params, { at: '.mode' }, 'a list or a kanban, and nothing else');
  assert.deepEqual(await subjectsOf(bruno, quotes), []);
  assert.equal((await bruno('PUT', `/boards/${quotes}`, { name: 'Pris', shared: false, mode: 'list', filter: {} })).body.code, 'boards.notYours');
  assert.deepEqual((await alice('PUT', `/boards/${quotes}`, { name: 'Pris' })).body.params, { at: '.shared' }, 'a change is said whole');
  assert.equal((await bruno('DELETE', `/boards/${quotes}`)).status, 403);
});

test('a member puts the boards of their menu in the order they want; it is theirs alone, and a new board comes last', async () => {
  const names = async (as: typeof alice): Promise<string[]> => (await as('GET', '/boards')).body.map((b: { name: string }) => b.name);
  const mine = (await bruno('POST', '/boards', { name: 'À moi', shared: false, mode: 'list', filter: {} })).body.id;
  assert.deepEqual(await names(bruno), ['Devis', 'À moi'], 'until arranged: the shared ones first');
  assert.equal((await bruno('PUT', '/boards/order', { boards: [mine, quotes] })).status, 200);
  assert.deepEqual(await names(bruno), ['À moi', 'Devis']);
  assert.equal((await alice('GET', '/boards')).body[0].id, quotes, 'the menu of another member is as it was');
  const before = (await alice('GET', '/boards')).body.map((b: { id: number }) => b.id);
  assert.equal((await alice('PUT', '/boards/order', { boards: [before.at(-1), 'x'] })).status, 400, 'a board is named by its number');
  assert.deepEqual((await alice('PUT', '/boards/order', { boards: [mine, mine] })).body.params, { at: '.boards' }, 'each once');
  assert.deepEqual((await alice('PUT', '/boards/order', {})).body.params, { at: '.boards' }, 'an order is a list');
  assert.equal((await alice('PUT', '/boards/order', { boards: [before.at(-1), mine] })).status, 200, 'a board one does not see is left out');
  assert.deepEqual((await alice('GET', '/boards')).body.map((b: { id: number }) => b.id), [before.at(-1), ...before.slice(0, -1)]);
  await bruno('POST', '/boards', { name: 'Plus tard', shared: false, mode: 'list', filter: {} });
  assert.deepEqual(await names(bruno), ['À moi', 'Devis', 'Plus tard']);
  assert.equal((await bruno('PUT', '/boards/order', { boards: [] })).status, 200);
  assert.deepEqual(await names(bruno), ['À moi', 'Devis', 'Plus tard'], 'nothing named: nothing moves');
});

test('deleting a board leaves its emails where they were', async () => {
  assert.deepEqual((await alice('DELETE', '/boards/first')).body.params, { at: '.id' }, 'a board is named by its number');
  assert.equal((await alice('DELETE', `/boards/${quotes}`)).status, 200);
  assert.equal(await boardRead(alice, quotes), null);
  assert.equal((await alice('GET', '/emails?box=sort')).body.emails.length, 3);
});

test('a filter is tried before any board keeps it: how many emails it would show, and the most recent', async () => {
  const before = (await alice('GET', '/boards')).body.length;
  assert.deepEqual((await alice('POST', '/boards/try', { filter: { mailbox: [1], unknown: 'x' } })).body.params, { at: '.filter.unknown' }, 'a filter says only what one filters on');
  const tried = (await alice('POST', '/boards/try', { filter: { attributes: { [topic]: ['1'], colour: ['red'] } } })).body;
  assert.deepEqual([tried.count, tried.threads.map((e: { subject: string }) => e.subject)], [1, ['Demande de devis pour 20 licences']]);
  assert.equal((await alice('POST', '/boards/try', { filter: {} })).body.count, 4, 'no condition keeps every email');
  assert.equal((await bruno('POST', '/boards/try', { filter: {} })).body.count, 0, 'each through the mailboxes they may use');
  assert.equal((await alice('GET', '/boards')).body.length, before, 'nothing is kept');
});
