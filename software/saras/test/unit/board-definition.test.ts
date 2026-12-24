// Every list of threads is a board, and what a board does is read from its definition (decision 0057):
// what the workflow gives for its steps, what a board a member kept says, and the address each is at.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { attributesOnCards, lastWordOnEveryCard, mailboxesOnCards, definitionOfBoard, definitionOfEveryStep, definitionOfStep, keepsStep, repliesAt, sameOrigin } from '../../shared/board-definition.ts';
import { STEPS, replies, stepOf } from '../../shared/workflow.ts';
import type { BoardFilter } from '../../shared/board.ts';
import { givenToMachinesOnly } from '../../shared/rule.ts';
import { conditionsOf } from '../../src/domain/boards/computations/boards.ts';
import { received } from '../../src/domain/emails/computations/sides.ts';
import { boxConditions } from '../../src/domain/emails/computations/search.ts';
import { boardHref, composingAt, editHref, openAt, originAt } from '../../web/pages/board-addresses.ts';
import { filterAt } from '../../web/pages/process-filter.ts';

test('the workflow gives a board for each step: its threads, as a list, ticked, and a reply where the step lets one be', () => {
  const said = STEPS.map((step) => ({ ...definitionOfStep(step), display: undefined }));
  assert.deepEqual(said, [
    { origin: { step: 'sort' }, filter: { attributes: { status: ['sort'] } }, mode: 'list', behavior: { reply: true, bulk: true }, display: undefined },
    { origin: { step: 'ours' }, filter: { attributes: { status: ['ours'] } }, mode: 'list', behavior: { reply: true, bulk: true }, display: undefined },
    { origin: { step: 'waiting' }, filter: { attributes: { status: ['waiting'] } }, mode: 'list', behavior: { reply: true, bulk: true }, display: undefined },
    { origin: { step: 'closed' }, filter: { attributes: { status: ['closed'] } }, mode: 'list', behavior: { reply: false, bulk: true }, display: undefined },
    { origin: { step: 'dropped' }, filter: { attributes: { status: ['dropped'] } }, mode: 'list', behavior: { reply: false, bulk: true }, display: undefined },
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
  assert.deepEqual([definitionOfEveryStep(true).mode, definitionOfEveryStep(true).behavior.bulk], ['list', true], 'its threads are ticked, as those of any list');
  assert.deepEqual(definitionOfEveryStep(true).filter, definitionOfEveryStep().filter);
});

test('a board a member kept says its filter and its mode; a reply is written from it, and its threads are ticked', () => {
  const kept = { id: 7, mode: 'kanban' as const, filter: { mailbox: [3] as [number] } };
  assert.deepEqual(definitionOfBoard(kept), { origin: { board: 7 }, filter: { mailbox: [3] }, mode: 'kanban', behavior: { reply: true, bulk: true }, display: { cardAttributes: 'all' } });
});

test('a reply is written where the board lets one be and the step does too', () => {
  const cases: [board: string, reply: boolean, status: string, replies: boolean][] = [
    ['a board that replies, a step that does', true, 'ours', true],
    ['a board that replies, a step that does not', true, 'closed', false],
    ['a board that replies, the step a thread starts in', true, 'sort', true],
    ['a board that only sorts, a step that replies', false, 'ours', false],
    ['a board that only sorts, a step that does not', false, 'closed', false],
    ['a step the workflow does not have', true, 'elsewhere', false],
  ];
  for (const [said, reply, status, replies] of cases) {
    const board = { ...definitionOfBoard({ id: 1, mode: 'list', filter: {} }), behavior: { reply, bulk: true } };
    assert.equal(repliesAt(board, status), replies, said);
  }
  for (const step of STEPS) assert.equal(repliesAt(definitionOfStep(step), step.key), replies(step), step.key);
  assert.equal(repliesAt(definitionOfEveryStep(), 'ours'), true);
  assert.equal(repliesAt(definitionOfEveryStep(), 'sort'), true);
  assert.equal(repliesAt(definitionOfEveryStep(), 'closed'), false);
});

test('a card shows the values of the attributes its board says: the organisation\'s own, those named, or none', () => {
  const attributes = [{ key: 'status', system: true }, { key: '4', system: false }, { key: '9', system: false }];
  const keys = (cardAttributes: 'all' | string[]): string[] => attributesOnCards({ display: { cardAttributes }, filter: {} }, attributes).map((a) => a.key);
  assert.deepEqual(keys('all'), ['4', '9']);
  assert.deepEqual(keys(['9']), ['9']);
  assert.deepEqual(keys(['9', '4']), ['4', '9'], 'in the order of the organisation');
  assert.deepEqual(keys(['status', '12']), ['status'], 'where it stands, when the board names it; an attribute that is gone, never');
  assert.deepEqual(keys([]), []);
});

test('a card leaves out the values of an attribute its board keeps one value of: every card would say it alike', () => {
  const attributes = [{ key: 'status', system: true }, { key: '4', system: false }, { key: '9', system: false }];
  const cases: [said: string, filter: BoardFilter, shown: string[]][] = [
    ['no filter', {}, ['4', '9']],
    ['one value of an attribute', { attributes: { 4: ['urgent'] } }, ['9']],
    ['two values of it: a card tells them apart', { attributes: { 4: ['urgent', 'later'] } }, ['4', '9']],
    ['one value of each', { attributes: { 4: ['urgent'], 9: ['7'] } }, []],
    ['a step, whose attribute no card shows anyway', { attributes: { status: ['ours'] } }, ['4', '9']],
  ];
  for (const [said, filter, shown] of cases) assert.deepEqual(attributesOnCards({ display: { cardAttributes: 'all' }, filter }, attributes).map((a) => a.key), shown, said);
  assert.deepEqual(attributesOnCards({ display: { cardAttributes: ['status'] }, filter: { attributes: { status: ['ours'] } } }, attributes), [], 'named, and kept one value of');
});

test('a value is given only to what nobody wrote by hand when every line that gives it speaks of newsletters or of machines', () => {
  const line = (gives: Record<string, string>, newsletter = false, machine = false) => ({ gives, newsletter, machine });
  const cases: [said: string, lines: ReturnType<typeof line>[], only: boolean][] = [
    ['no line gives it', [line({ 4: 'other' }, true)], false],
    ['a line of newsletters', [line({ 4: 'news' }, true)], true],
    ['a line of what a machine sent', [line({ 4: 'news' }, false, true)], true],
    ['one of newsletters, one of a sender', [line({ 4: 'news' }, true), line({ 4: 'news' })], false],
    ['a line of newsletters that gives another attribute that value', [line({ 9: 'news' }, true)], false],
  ];
  for (const [said, lines, only] of cases) assert.equal(givenToMachinesOnly(lines, '4', 'news'), only, said);
});

test('a card names its mailbox among those its board may show: those its filter keeps, or every one the member sees', () => {
  const mailboxes = [{ id: 3 }, { id: 5 }, { id: 8 }];
  const cases: [said: string, filter: BoardFilter, among: number[]][] = [
    ['no filter', {}, [3, 5, 8]],
    ['a filter on something else', { lastWord: 'theirs' }, [3, 5, 8]],
    ['two mailboxes kept', { mailbox: [8, 3] }, [3, 8]],
    ['one kept, which every card would say alike', { mailbox: [5] }, [5]],
    ['one the member does not see', { mailbox: [4] }, []],
  ];
  for (const [said, filter, among] of cases) assert.deepEqual(mailboxesOnCards({ filter }, mailboxes).map((m) => m.id), among, said);
});

test('no card says who wrote last where every card of its board would say it alike', () => {
  const machines = (key: string, value: string): boolean => key === '4' && ['news', 'alerts'].includes(value);
  const cases: [said: string, filter: BoardFilter, unsaid: string | undefined][] = [
    ['no filter', {}, undefined],
    ['who wrote last, them', { lastWord: 'theirs' }, 'theirs'],
    ['who wrote last, us', { lastWord: 'ours' }, 'ours'],
    ['a value only newsletters and machines are given', { attributes: { 4: ['news'] } }, 'theirs'],
    ['two such values', { attributes: { 4: ['news', 'alerts'] } }, 'theirs'],
    ['one such, one a person may be given', { attributes: { 4: ['news', 'person'] } }, undefined],
    ['such a value, and a step', { attributes: { status: ['sort'], 4: ['alerts'] } }, 'theirs'],
    ['such a value, but kept where we wrote last', { attributes: { 4: ['news'] }, lastWord: 'ours' }, 'ours'],
    ['a value of another attribute', { attributes: { 9: ['news'] } }, undefined],
  ];
  for (const [said, filter, unsaid] of cases) assert.equal(lastWordOnEveryCard({ filter }, machines), unsaid, said);
});

test('two definitions come from the same place when they name the same board, or the same step', () => {
  assert.ok(sameOrigin({ board: 3 }, { board: 3 }));
  assert.ok(sameOrigin({ step: 'ours' }, definitionOfStep(stepOf('ours')).origin));
  assert.ok(!sameOrigin({ board: 3 }, { board: 4 }));
  assert.ok(!sameOrigin({ step: 'ours' }, { step: 'all' }));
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
  ['#/inbox', { step: 'ours' }, { threadId: null, search: '', opened: null, composing: null }],
  ['#/to-sort/12', { step: 'sort' }, { threadId: 12, search: '', opened: null, composing: null }],
  ['#/replied/12?search=quote+2027&open=4%2C5', { step: 'waiting' }, { threadId: 12, search: 'quote 2027', opened: [4, 5], composing: null }],
  ['#/process/12', { step: 'all' }, { threadId: 12, search: '', opened: null, composing: null }],
  ['#/process?search=kestrel', { step: 'all' }, { threadId: null, search: 'kestrel', opened: null, composing: null }],
  // Where the process searched was before it was a kanban: an address kept still leads to it.
  ['#/search?search=kestrel', { step: 'all' }, { threadId: null, search: 'kestrel', opened: null, composing: null }],
  ['#/boards/3', { board: 3 }, { threadId: null, search: '', opened: null, composing: null }],
  ['#/boards/3?thread=12&reply=end&open=', { board: 3 }, { threadId: 12, search: '', opened: [], composing: null }],
  // A new email written on the board (decision 0075): where the board says, or in the step of a column.
  ['#/boards/3?new=', { board: 3 }, { threadId: null, search: '', opened: null, composing: '' }],
  ['#/process?filter=%7B%7D&new=ours', { step: 'all' }, { threadId: null, search: '', opened: null, composing: 'ours' }],
  // An address kept before the steps were renamed (decision 0131) begins in the step it named.
  ['#/process?new=todo', { step: 'all' }, { threadId: null, search: '', opened: null, composing: 'ours' }],
];

test('a filter an address kept says the steps as they are named today', () => {
  const said = (filter: object) => filterAt(new URLSearchParams({ filter: JSON.stringify(filter) }));
  assert.deepEqual(said({ attributes: { status: ['todo', 'ignored', 'sort'], 1002: ['none'] } }), { attributes: { status: ['ours', 'dropped', 'sort'], 1002: ['none'] } });
  assert.deepEqual(said({ mailbox: [1] }), { mailbox: [1] });
});

test('a board is at one address, which says the thread open, what is searched and the emails unfolded', () => {
  for (const [href, origin, open] of ADDRESSES) {
    const place = placeOf(href);
    const named = originAt(place);
    assert.deepEqual(named, origin, href);
    assert.deepEqual(openAt(named!, place), open, href);
  }
  assert.equal(boardHref({ step: 'ours' }), '#/inbox');
  assert.equal(boardHref({ step: 'all' }, 'kestrel'), '#/process?search=kestrel');
  assert.equal(boardHref({ step: 'waiting' }, 'quote 2027', 12, [4, 5]), '#/replied/12?search=quote+2027&open=4%2C5');
  assert.equal(boardHref({ board: 3 }, '', 12, [], { reply: 'end' }), '#/boards/3?thread=12&reply=end&open=');
  assert.equal(boardHref({ step: 'closed' }), '#/no-reply');
  // New email keeps the board on screen, as it is filtered; from a page that is no board, it opens on the one given.
  assert.equal(composingAt(placeOf('#/boards/3?thread=12'), { step: 'all' }), '#/boards/3?new=');
  assert.equal(composingAt(placeOf('#/process/12?filter=%7B%22lastWord%22%3A%22ours%22%7D'), { step: 'ours' }, 'waiting'), '#/process?filter=%7B%22lastWord%22%3A%22ours%22%7D&new=waiting');
  assert.equal(composingAt(placeOf('#/settings'), { step: 'ours' }), '#/inbox?new=');
  assert.equal(boardHref({ step: 'dropped' }), '#/ignored');
});

test('an address that names no board names none, and only a board a member kept has a form', () => {
  for (const href of ['#/settings', '#/boards', '#/boards/new', '#/mailboxes/3']) assert.equal(originAt(placeOf(href)), null, href);
  assert.equal(editHref({ board: 3 }), '#/boards/edit/3');
  assert.equal(editHref({ step: 'ours' }), null);
});

test('a board keeps every step, unless its filter names those it keeps: a kanban folds the columns of the others', () => {
  const kept = (filter: Parameters<typeof definitionOfEveryStep>[1]) => STEPS.filter((step) => keepsStep(definitionOfEveryStep(false, filter), step.key)).map((step) => step.key);
  assert.deepEqual(kept({}), ['sort', 'ours', 'waiting', 'closed', 'dropped']);
  assert.deepEqual(kept({ attributes: { '7': ['red'] } }), ['sort', 'ours', 'waiting', 'closed', 'dropped']);
  assert.deepEqual(kept({ attributes: { status: ['ours', 'waiting'] } }), ['ours', 'waiting']);
  assert.deepEqual(kept({ attributes: { status: ['sort'], '7': ['red'] } }), ['sort']);
});
