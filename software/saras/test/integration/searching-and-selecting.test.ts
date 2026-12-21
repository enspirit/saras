// Searching a list of emails, and acting on several at once: those ticked, or all of a box or a
// board as searched, named by the view and never one by one.
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { boxConditions, searchConditions, searchGiven } from '../../src/domain/emails/computations/search.ts';
import { TICKED_MAX, selectionGiven, viewGiven } from '../../src/domain/emails/computations/selection.ts';
import { boardRead, createClient, join } from '../support/client.ts';
import { connectInbox } from '../support/connected-mailbox.ts';
import { startStack } from '../support/stack.ts';
import type { Stack } from '../support/stack.ts';

test('a search is trimmed and cut; each of its words is a condition on four columns, taken literally', () => {
  assert.equal(searchGiven('  devis  '), 'devis');
  assert.equal(searchGiven(42), '');
  assert.equal(searchGiven('x'.repeat(500)).length, 200);
  const { sql, params } = searchConditions('50%  off', 4);
  assert.deepEqual(params, ['%50\\%%', '%off%']);
  assert.equal(sql[1], '(e.from_name ILIKE $5 OR e.from_addr ILIKE $5 OR e.subject ILIKE $5 OR e.body_text ILIKE $5)');
  assert.deepEqual(searchConditions(' ', 3), { sql: [], params: [] });
});

test('a box is the step it holds, every box no step at all; what is searched in it follows', () => {
  assert.deepEqual(boxConditions({ box: 'ours' }), { sql: ['t.status = $3'], params: ['ours'] });
  assert.deepEqual(boxConditions({ box: 'all' }), { sql: [], params: [] });
  const searched = boxConditions({ box: 'waiting', search: 'devis' });
  assert.deepEqual(searched.params, ['waiting', '%devis%']);
  assert.match(searched.sql[1]!, /e\.subject ILIKE \$4 /);
  const everywhere = boxConditions({ box: 'all', search: 'devis' });
  assert.deepEqual([everywhere.params, everywhere.sql.length], [['%devis%'], 1]);
  assert.match(everywhere.sql[0]!, /e\.subject ILIKE \$3 /);
});

test('a selection is emails ticked, a few hundred at most, or all of a view, named by the view', () => {
  const code = (value: unknown): string => {
    const verdict = selectionGiven(value);
    return verdict.ok ? JSON.stringify(verdict.value) : verdict.refusal.problem.code;
  };
  assert.equal(code({ ids: [3, '4', 3] }), '{"ids":[3,4]}');
  assert.equal(code({ ids: [] }), 'emails.selectionInvalid');
  assert.equal(code({ ids: [1, 'x'] }), 'emails.selectionInvalid');
  assert.equal(code({ ids: Array.from({ length: TICKED_MAX + 1 }, (_, i) => i + 1) }), 'emails.selectionInvalid');
  assert.equal(code({ all: { box: 'closed', search: ' claire ' } }), '{"all":{"box":"closed","search":"claire"}}');
  assert.equal(code({ all: { board: '7' } }), '{"all":{"board":7,"search":""}}');
  assert.equal(code(null), 'emails.selectionInvalid');
  assert.deepEqual(viewGiven({ box: 'nowhere' }), { box: 'sort', search: '' });
});

let stack: Stack;
before(async () => (stack = await startStack()));
after(() => stack.stop());

const alice = createClient(() => stack.url);
const bruno = createClient(() => stack.url);
const subjects = async (path: string): Promise<string[]> => {
  const { emails, threads } = (await alice('GET', path)).body;
  return (emails ?? threads).map((e: { subject: string }) => e.subject).sort();
};
const box = async (name: string): Promise<{ subject: string; id: number; status: string; attributes: Record<string, { value: string }> }[]> =>
  (await alice('GET', `/emails?box=${name}`)).body.emails;

test('a box is searched in who sent each email, its subject and its text; every word must be found', async () => {
  assert.equal((await alice('POST', '/auth/signup', { email: 'alice@acme.example', password: 'un-bon-mot-de-passe', organization: 'Acme' })).status, 201);
  await connectInbox(alice, stack.imapAccount);
  const newsletter = (await box('sort')).find((e) => /actus/.test(e.subject))!;
  assert.equal((await alice('POST', `/emails/${newsletter.id}/status`, { status: 'closed' })).status, 200);
  assert.deepEqual(await subjects('/emails?box=sort&search=DEVIS'), ['Demande de devis pour 20 licences']);
  assert.deepEqual(await subjects('/emails?box=sort&search=claire'), ['Demande de devis pour 20 licences'], 'by the name of who sent it');
  assert.deepEqual(await subjects('/emails?box=sort&search=client.example'), ['Demande de devis pour 20 licences', 'Report de notre rendez-vous'], 'by their address');
  assert.deepEqual(await subjects('/emails?box=sort&search=client.example%20rendez-vous'), ['Report de notre rendez-vous']);
  assert.deepEqual(await subjects('/emails?box=sort&search=actus'), [], 'the newsletter, marked solved, is not in this box');
  assert.deepEqual(await subjects('/emails?box=all&search=actus'), ['Les 10 actus de la semaine'], 'it is among every box');
  assert.deepEqual(await subjects('/emails?box=sort&search=%25'), [], 'a % is a % and not "anything"');
});

test('what an email says is shown from a little before the word searched', async () => {
  const [found] = (await alice('GET', '/emails?box=sort&search=personnes')).body.emails;
  assert.match(found.snippet, /personnes/);
});

test('a board is searched among what it shows', async () => {
  const make = async (filter: unknown): Promise<number> => (await alice('POST', '/boards', { name: 'Clients', shared: false, mode: 'list', filter })).body.id;
  const [every, elsewhere] = [await make({}), await make({ mailbox: [999_999] })];
  const found = async (board: number, search: string): Promise<string[]> => ((await boardRead(alice, board, search))?.threads ?? []).map((e: { subject: string }) => e.subject);
  assert.deepEqual(await found(every, 'rendez-vous'), ['Report de notre rendez-vous']);
  assert.deepEqual(await found(every, 'nulle-part'), []);
  assert.deepEqual(await found(elsewhere, 'rendez-vous'), [], 'what the board does not show is not found there');
});

test('what a member may not see is not acted on, whether ticked or in a board that is not theirs', async () => {
  await join(alice, bruno, 'bruno@acme.example');
  const ids = (await box('sort')).map((e) => e.id);
  assert.deepEqual((await bruno('POST', '/emails/selection/status', { selection: { ids }, status: 'dropped' })).body, { changed: 0 }, "alice's mailbox is her own");
  const board = (await alice('POST', '/boards', { name: 'Mine', shared: false, mode: 'list', filter: {} })).body.id;
  assert.equal((await bruno('POST', '/emails/selection/status', { selection: { all: { board } }, status: 'dropped' })).status, 404);
  assert.equal((await box('sort')).length, 3);
});
