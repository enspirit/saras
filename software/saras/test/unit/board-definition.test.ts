// Every list of threads is a board, and what a board does is read from its definition (decision 0057):
// what the workflow gives for its steps, what a board a member kept says, and the address each is at.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { attributesOnCards, definitionOfBoard, definitionOfEveryStep, definitionOfStep, repliesAt, sameOrigin } from '../../shared/board-definition.ts';
import { STEPS, replies, stepOf } from '../../shared/workflow.ts';
import { conditionsOf } from '../../src/domain/boards/computations/boards.ts';
import { received } from '../../src/domain/emails/computations/sides.ts';
import { boxConditions } from '../../src/domain/emails/computations/search.ts';
import { boardHref, composingAt, editHref, openAt, originAt } from '../../web/pages/board-addresses.ts';

test('the workflow gives a board for each step: its threads, as a list, and a reply where the step lets one be', () => {
  const said = STEPS.map((step) => ({ ...definitionOfStep(step), display: undefined }));
  assert.deepEqual(said, [
    { origin: { step: 'sort' }, filter: { attributes: { status: ['sort'] } }, mode: 'list', behavior: { reply: true, bulk: false }, display: undefined },
    { origin: { step: 'todo' }, filter: { attributes: { status: ['todo'] } }, mode: 'list', behavior: { reply: true, bulk: false }, display: undefined },
    { origin: { step: 'sent' }, filter: { attributes: { status: ['sent'] } }, mode: 'list', behavior: { reply: true, bulk: false }, display: undefined },
    { origin: { step: 'none' }, filter: { attributes: { status: ['none'] } }, mode: 'list', behavior: { reply: false, bulk: false }, display: undefined },
    { origin: { step: 'ignored' }, filter: { attributes: { status: ['ignored'] } }, mode: 'list', behavior: { reply: false, bulk: false }, display: undefined },
  ]);
});

test('the filter of the board of a step keeps the very emails the server lists for it', () => {
  for (const step of STEPS) {
    const asBoard = conditionsOf(definitionOfStep(step).filter, 3);
    const asStep = received(boxConditions({ box: step.key }));
    assert.deepEqual(asBoard.sql, asStep.sql.map((sql) => sql.replace('= $3', '= ANY($3)')), step.key);
    assert.deepEqual(asBoard.params, [asStep.params]);
  }
  assert.deepEqual(conditionsOf(definitionOfEveryStep().filter, 3), received(boxConditions({ box: 'all' })));
});

test('the process is a kanban, and the list of what is searched in every step: a kanban is not searched', () => {
  assert.equal(definitionOfEveryStep().mode, 'kanban');
  assert.equal(definitionOfEveryStep(true).mode, 'list');
  assert.deepEqual(definitionOfEveryStep(true).filter, definitionOfEveryStep().filter);
});

test('a board a member kept says its filter and its mode; a reply is written from it, and its threads are ticked', () => {
  const kept = { id: 7, mode: 'kanban' as const, filter: { mailbox: [3] as [number] } };
  assert.deepEqual(definitionOfBoard(kept), { origin: { board: 7 }, filter: { mailbox: [3] }, mode: 'kanban', behavior: { reply: true, bulk: true }, display: { cardAttributes: 'all' } });
});

test('a reply is written where the board lets one be and the step does too', () => {
  const cases: [board: string, reply: boolean, status: string, replies: boolean][] = [
    ['a board that replies, a step that does', true, 'todo', true],
    ['a board that replies, a step that does not', true, 'none', false],
    ['a board that replies, the step a thread starts in', true, 'sort', true],
    ['a board that only sorts, a step that replies', false, 'todo', false],
    ['a board that only sorts, a step that does not', false, 'none', false],
    ['a step the workflow does not have', true, 'elsewhere', false],
  ];
  for (const [said, reply, status, replies] of cases) {
    const board = { ...definitionOfBoard({ id: 1, mode: 'list', filter: {} }), behavior: { reply, bulk: true } };
    assert.equal(repliesAt(board, status), replies, said);
  }
  for (const step of STEPS) assert.equal(repliesAt(definitionOfStep(step), step.key), replies(step), step.key);
  assert.equal(repliesAt(definitionOfEveryStep(), 'todo'), true);
  assert.equal(repliesAt(definitionOfEveryStep(), 'sort'), true);
  assert.equal(repliesAt(definitionOfEveryStep(), 'none'), false);
});

test('a card shows the values of the attributes its board says: the organisation\'s own, those named, or none', () => {
  const attributes = [{ key: 'status', system: true }, { key: '4', system: false }, { key: '9', system: false }];
  const keys = (cardAttributes: 'all' | string[]): string[] => attributesOnCards({ cardAttributes }, attributes).map((a) => a.key);
  assert.deepEqual(keys('all'), ['4', '9']);
  assert.deepEqual(keys(['9']), ['9']);
  assert.deepEqual(keys(['9', '4']), ['4', '9'], 'in the order of the organisation');
  assert.deepEqual(keys(['status', '12']), ['status'], 'where it stands, when the board names it; an attribute that is gone, never');
  assert.deepEqual(keys([]), []);
});

test('two definitions come from the same place when they name the same board, or the same step', () => {
  assert.ok(sameOrigin({ board: 3 }, { board: 3 }));
  assert.ok(sameOrigin({ step: 'todo' }, definitionOfStep(stepOf('todo')).origin));
  assert.ok(!sameOrigin({ board: 3 }, { board: 4 }));
  assert.ok(!sameOrigin({ step: 'todo' }, { step: 'all' }));
  assert.ok(!sameOrigin(null, null));
});

/** An address as the application reads it (web/navigation.ts). */
function placeOf(href: string) {
  const [path = '', query = ''] = href.replace(/^#\/?/, '').split('?');
  const [page = '', first = '', second = ''] = path.split('/');
  const numbered = /^\d+$/.test(first);
  return { page, part: numbered ? '' : first, id: numbered ? Number(first) : second ? Number(second) : null, query: new URLSearchParams(query) };
}

/** Addresses, the board each names and what it says of it. */
const ADDRESSES: [href: string, origin: object, open: object][] = [
  ['#/inbox', { step: 'todo' }, { threadId: null, search: '', opened: null, composing: null }],
  ['#/to-sort/12', { step: 'sort' }, { threadId: 12, search: '', opened: null, composing: null }],
  ['#/replied/12?search=quote+2027&open=4%2C5', { step: 'sent' }, { threadId: 12, search: 'quote 2027', opened: [4, 5], composing: null }],
  ['#/process/12', { step: 'all' }, { threadId: 12, search: '', opened: null, composing: null }],
  ['#/process?search=kestrel', { step: 'all' }, { threadId: null, search: 'kestrel', opened: null, composing: null }],
  // Where the process searched was before it was a kanban: an address kept still leads to it.
  ['#/search?search=kestrel', { step: 'all' }, { threadId: null, search: 'kestrel', opened: null, composing: null }],
  ['#/boards/3', { board: 3 }, { threadId: null, search: '', opened: null, composing: null }],
  ['#/boards/3?thread=12&reply=end&open=', { board: 3 }, { threadId: 12, search: '', opened: [], composing: null }],
  // A new email written on the board (decision 0075): where the board says, or in the step of a column.
  ['#/boards/3?new=', { board: 3 }, { threadId: null, search: '', opened: null, composing: '' }],
  ['#/process?filter=%7B%7D&new=todo', { step: 'all' }, { threadId: null, search: '', opened: null, composing: 'todo' }],
];

test('a board is at one address, which says the thread open, what is searched and the emails unfolded', () => {
  for (const [href, origin, open] of ADDRESSES) {
    const place = placeOf(href);
    const named = originAt(place);
    assert.deepEqual(named, origin, href);
    assert.deepEqual(openAt(named!, place), open, href);
  }
  assert.equal(boardHref({ step: 'todo' }), '#/inbox');
  assert.equal(boardHref({ step: 'all' }, 'kestrel'), '#/process?search=kestrel');
  assert.equal(boardHref({ step: 'sent' }, 'quote 2027', 12, [4, 5]), '#/replied/12?search=quote+2027&open=4%2C5');
  assert.equal(boardHref({ board: 3 }, '', 12, [], { reply: 'end' }), '#/boards/3?thread=12&reply=end&open=');
  assert.equal(boardHref({ step: 'none' }), '#/no-reply');
  // New email keeps the board on screen, as it is filtered; from a page that is no board, it opens on the one given.
  assert.equal(composingAt(placeOf('#/boards/3?thread=12'), { step: 'all' }), '#/boards/3?new=');
  assert.equal(composingAt(placeOf('#/process/12?filter=%7B%22lastWord%22%3A%22ours%22%7D'), { step: 'todo' }, 'sent'), '#/process?filter=%7B%22lastWord%22%3A%22ours%22%7D&new=sent');
  assert.equal(composingAt(placeOf('#/settings'), { step: 'todo' }), '#/inbox?new=');
  assert.equal(boardHref({ step: 'ignored' }), '#/ignored');
});

test('an address that names no board names none, and only a board a member kept has a form', () => {
  for (const href of ['#/settings', '#/boards', '#/boards/new', '#/mailboxes/3']) assert.equal(originAt(placeOf(href)), null, href);
  assert.equal(editHref({ board: 3 }), '#/boards/edit/3');
  assert.equal(editHref({ step: 'todo' }), null);
});
