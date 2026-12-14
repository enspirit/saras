// Boards: named views of emails, defined by a filter on their attributes.
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import type { BoardFilter } from '../../shared/board.ts';
import { boardsArranged, conditionsInStep, conditionsOf, conditionsOfEach, filterKept, managesBoard, mayShare } from '../../src/domain/boards/computations/boards.ts';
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
  const filter = { mailbox: [3, 4], attributes: { status: ['todo'], 12: ['2'], colour: ['red'] }, received: 7, from: 'claire', attachment: true } as BoardFilter;
  assert.deepEqual(filterKept(filter), { mailbox: [3, 4], attributes: { status: ['todo'], 12: ['2'] }, received: 7, from: 'claire', attachment: true });
  assert.deepEqual(filterKept({ attributes: { colour: ['red'] } } as BoardFilter), {}, 'a condition on no attribute we know says nothing');
  assert.deepEqual(filterKept({ from: 'client.example', except: { attributes: { 12: ['1'], colour: ['red'] }, keywords: 'promo' } } as BoardFilter), { from: 'client.example', except: { attributes: { 12: ['1'] }, keywords: 'promo' } });
});

test('only administrators share a board; its owner manages it, administrators when it is shared', () => {
  assert.equal(outcome(mayShare(actorWith(1, 'user'), true)), 'forbidden: boards.sharedByAdministrators');
  assert.deepEqual([outcome(mayShare(actorWith(1, 'user'), false)), outcome(mayShare(actorWith(1, 'admin'), true))], ['ok', 'ok']);
  assert.equal(managesBoard(actorWith(7, 'user'), { shared: false, user_id: 7 }), true);
  assert.equal(managesBoard(actorWith(8, 'admin'), { shared: false, user_id: 7 }), false);
  assert.equal(managesBoard(actorWith(7, 'user'), { shared: true, user_id: 7 }), false);
});

test('each condition of a filter is one condition on emails, with its own parameter', () => {
  const { sql, params } = conditionsOf({ attributes: { status: ['todo', 'sent'], 12: ['2'] }, mailbox: [3], received: 7, from: '50%_off', keywords: 'devis  licences', attachment: false }, 3);
  assert.deepEqual(params, [['2'], ['todo', 'sent'], [3], 7, '%50\\%\\_off%', '%devis%', '%licences%']);
  assert.equal(sql.length, 9);
  assert.equal(sql[0], RECEIVED, 'before any other, and with no parameter: a board shows what was received');
  assert.equal(sql[1], `(t.attributes_json::jsonb -> '12' ->> 'value') = ANY($3)`);
  assert.equal(sql[2], 't.status = ANY($4)');
  assert.match(sql[7]!, /subject ILIKE \$9 OR e\.body_text ILIKE \$9/);
  assert.equal(sql[8], `e.attachments_json = '[]'`);
  assert.deepEqual(conditionsOf({}, 3), { sql: [RECEIVED], params: [] }, 'an empty filter shows every email received');
  // Whatever a filter holds, its values travel as parameters; of the key of an attribute only a number is written.
  const hostile = conditionsOf({ attributes: { "1' OR '1'='1": ["x' OR '1'='1"] }, from: "'; DROP TABLE emails; --" }, 3);
  assert.deepEqual(hostile.sql, [RECEIVED, `(t.attributes_json::jsonb -> 'NaN' ->> 'value') = ANY($3)`, '(e.from_name ILIKE $4 OR e.from_addr ILIKE $4)']);
  assert.deepEqual(hostile.params, [["x' OR '1'='1"], "%'; DROP TABLE emails; --%"]);
});

test('what an email must not be is the same condition, not true: after the others, each word on its own', () => {
  const { sql, params } = conditionsOf({ attributes: { status: ['todo'] }, attachment: true, except: { attributes: { 12: ['2'] }, mailbox: [3], from: 'no_reply', keywords: 'promo soldes' } }, 3);
  assert.deepEqual(params, [['todo'], ['2'], [3], '%no\\_reply%', '%promo%', '%soldes%']);
  assert.deepEqual(sql, [
    RECEIVED,
    't.status = ANY($3)',
    `((t.attributes_json::jsonb -> '12' ->> 'value') = ANY($4)) IS NOT TRUE`,
    '(e.account_id = ANY($5)) IS NOT TRUE',
    '((e.from_name ILIKE $6 OR e.from_addr ILIKE $6)) IS NOT TRUE',
    '((e.subject ILIKE $7 OR e.body_text ILIKE $7)) IS NOT TRUE',
    '((e.subject ILIKE $8 OR e.body_text ILIKE $8)) IS NOT TRUE',
    `e.attachments_json <> '[]'`,
  ]);
  assert.deepEqual(conditionsOf({ except: {} }, 3), { sql: [RECEIVED], params: [] });
});

test('the conditions of several filters are numbered one after the other, to be met in one statement', () => {
  const each = conditionsOfEach([{ from: 'a', keywords: 'b c' }, {}, { attachment: true }, { mailbox: [3], except: { from: 'd' } }], 3);
  assert.deepEqual(each.map(({ params }) => params), [['%a%', '%b%', '%c%'], [], [], [[3], '%d%']]);
  assert.match(each[0]!.sql[3]!, /ILIKE \$5 /);
  assert.deepEqual(each[1], { sql: [RECEIVED], params: [] });
  assert.deepEqual(each[2]!.sql, [RECEIVED, `e.attachments_json <> '[]'`]);
  assert.deepEqual(each[3]!.sql, [RECEIVED, 'e.account_id = ANY($6)', '((e.from_name ILIKE $7 OR e.from_addr ILIKE $7)) IS NOT TRUE'], 'after the three of the first: the others have none');
  assert.deepEqual(conditionsOfEach([], 3), []);
});

test('who wrote last is a condition on the newest email of the thread, ours or not; the process asks a filter a step at a time', () => {
  const lastIs = (word: 'theirs' | 'ours'): string => conditionsOf({ lastWord: word }, 3).sql[1]!;
  assert.match(lastIs('ours'), /^\(SELECT \(\(y\.sent OR .+ FROM emails y WHERE y\.thread_ref = e\.thread_ref ORDER BY y\.date DESC, y\.id DESC LIMIT 1\) IS TRUE$/);
  assert.equal(lastIs('theirs'), lastIs('ours').replace(/IS TRUE$/, 'IS NOT TRUE'));
  assert.deepEqual(conditionsOf({ lastWord: 'ours' }, 3).params, []);

  const inStep = conditionsInStep({ from: 'claire', lastWord: 'theirs' }, 'sent', 3);
  assert.equal(inStep.sql.at(-1), 't.status = $4');
  assert.deepEqual(inStep.params, ['%claire%', 'sent']);
  assert.deepEqual(conditionsInStep({}, 'sort', 3), { sql: [RECEIVED, 't.status = $3'], params: ['sort'] });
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

test('a member makes a board; it shows the emails its filter keeps, and says how many', async () => {
  assert.equal((await alice('POST', '/auth/signup', { email: 'alice@acme.example', password: 'un-bon-mot-de-passe', organization: 'Acme' })).status, 201);
  await connectInbox(alice, stack.imapAccount);
  assert.equal((await alice('POST', '/boards', { name: ' ', shared: false, mode: 'list', filter: {} })).body.code, 'boards.nameRequired');
  assert.deepEqual((await alice('POST', '/boards', { name: 'Devis', filter: {} })).body.params, { at: '.shared' }, 'a board is given whole, as its type says');
  const made = await alice('POST', '/boards', { name: 'Devis', shared: false, mode: 'list', filter: { keywords: 'devis', attributes: { status: ['sort'] } } });
  assert.equal(made.status, 201);
  assert.deepEqual([made.body.name, made.body.shared, made.body.canManage, made.body.count, made.body.mode], ['Devis', false, true, 1, 'list']);
  quotes = made.body.id;
  assert.deepEqual(await subjectsOf(alice, quotes), ['Demande de devis pour 20 licences']);
});

test('the attributes combine: sender, how recent, attachments, where a member put the email', async () => {
  const board = async (filter: unknown): Promise<number> => (await alice('POST', '/boards', { name: 'x', shared: false, mode: 'list', filter })).body.count;
  const [newsletter] = (await alice('GET', '/emails?box=sort&search=actus')).body.emails;
  assert.equal((await alice('POST', `/emails/${newsletter.id}/status`, { status: 'none' })).status, 200);
  assert.equal(await board({}), 4, 'no condition: every email kept from the mailbox, the newsletter marked solved included');
  assert.equal(await board({ from: 'client.example' }), 2);
  assert.equal(await board({ from: 'client.example', keywords: 'rendez-vous' }), 1);
  assert.equal(await board({ received: 1 }), 4);
  assert.equal(await board({ attributes: { status: ['none'] } }), 1, 'the newsletter, which a member marked solved');
  assert.equal(await board({ attachment: true }), 0);
  assert.equal(await board({ attributes: { status: ['sent', 'ignored'] } }), 0);
  assert.equal(await board({ mailbox: [999] }), 0, 'a mailbox one does not have shows nothing');
});

test('a condition is said the other way round: the sender is not, the keywords do not appear, the attribute is not', async () => {
  const board = async (filter: unknown): Promise<number> => (await alice('POST', '/boards', { name: 'x', shared: false, mode: 'list', filter })).body.count;
  assert.equal(await board({ except: { from: 'client.example' } }), 2, 'the newsletter and the thank-you note');
  assert.equal(await board({ except: { from: 'CLAIRE MARTIN' } }), 3, 'by the name as by the address, whatever the case');
  assert.equal(await board({ from: 'client.example', except: { from: 'sophie' } }), 1, 'a sender, but not this one');
  assert.equal(await board({ from: 'client.example', except: { keywords: 'rendez-vous' } }), 1);
  assert.equal(await board({ except: { keywords: 'devis rendez-vous' } }), 2, 'none of the words may appear');
  assert.equal(await board({ except: { attributes: { status: ['none'] } } }), 3, 'all but the newsletter');
  assert.equal(await board({ except: { attributes: { status: ['sort', 'todo', 'none'] } } }), 0);
  assert.equal(await board({ except: { mailbox: [999] } }), 4);
  const topic = (await alice('POST', '/attributes', { name: 'Topic', values: ['Sales', 'Planning'] })).body.key;
  assert.deepEqual([await board({ attributes: { [topic]: ['1'] } }), await board({ except: { attributes: { [topic]: ['1'] } } })], [0, 4], 'an email without a value for an attribute is not that value');
  const kept = (await alice('GET', '/boards')).body.at(-1);
  assert.deepEqual(kept.filter, { except: { attributes: { [topic]: ['1'] } } }, 'a board keeps what it leaves out');
});

test('the list counts the emails of each board as the board itself does, however many boards and conditions', async () => {
  const listed: { id: number; count: number; filter: unknown }[] = (await alice('GET', '/boards')).body;
  assert.ok(listed.length > 15 && new Set(listed.map((board) => board.count)).size > 3, 'boards of every kind, showing different numbers');
  for (const { id, count, filter } of listed) assert.equal(count, Object.values<number>((await alice('POST', '/boards/process', { filter })).body.counts).reduce((sum, n) => sum + n, 0), `board ${id}`);
});

test('a personal board is its owner\'s alone; an administrator shares one with every member', async () => {
  await join(alice, bruno, 'bruno@acme.example');
  assert.deepEqual((await bruno('GET', '/boards')).body, []);
  assert.equal(await boardRead(bruno, quotes), null);
  assert.equal((await bruno('POST', '/boards', { name: 'À moi', shared: true, mode: 'list', filter: {} })).body.code, 'boards.sharedByAdministrators');
  assert.equal((await alice('PUT', `/boards/${quotes}`, { name: 'Devis', shared: true, mode: 'kanban', filter: { keywords: 'devis' } })).status, 200);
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
  assert.deepEqual((await alice('POST', '/boards/try', { filter: { keywords: 'devis', unknown: 'x' } })).body.params, { at: '.filter.unknown' }, 'a filter says only what one filters on');
  const tried = (await alice('POST', '/boards/try', { filter: { keywords: 'devis', attributes: { colour: ['red'] } } })).body;
  assert.deepEqual([tried.count, tried.threads.map((e: { subject: string }) => e.subject)], [1, ['Demande de devis pour 20 licences']]);
  assert.equal((await alice('POST', '/boards/try', { filter: {} })).body.count, 4, 'no condition keeps every email');
  assert.equal((await bruno('POST', '/boards/try', { filter: {} })).body.count, 0, 'each through the mailboxes they may use');
  assert.equal((await alice('GET', '/boards')).body.length, before, 'nothing is kept');
});
