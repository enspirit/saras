// The operations of the browser (web/operation.ts) and what it keeps of the settings of the
// organisation (web/kept.ts): a reading is asked once, and the operation that changes it says so.
// Decision 0064. Run alone with
//   node --test test/unit/browser-operations.test.ts
import assert from 'node:assert/strict';
import { globSync, readFileSync } from 'node:fs';
import { basename, join, relative } from 'node:path';
import { beforeEach, test } from 'node:test';
import { forget, kept, KEPT_FOR } from '../../web/kept.ts';
import type { Kept } from '../../web/kept.ts';
import { operation, run } from '../../web/operation.ts';
import type { Operation } from '../../web/operation.ts';

const root = join(import.meta.dirname, '../..');

/** A reading that counts how often the server is asked, at a clock the test turns. */
function reading(name: Kept = 'attributes') {
  const state = { asked: 0, now: 0, fails: false };
  const ask = async (): Promise<number> => {
    state.asked += 1;
    if (state.fails) throw new Error('refused');
    return state.asked;
  };
  return { state, read: kept(name, ask, () => state.now) };
}

beforeEach(() => forget('everything'));

test('a reading is asked of the server once, and answered from what was kept after that', async () => {
  const { state, read } = reading();
  assert.deepEqual([await read(), await read(), await read()], [1, 1, 1]);
  assert.equal(state.asked, 1);
});

test('two pages asking at once share one request', async () => {
  const { state, read } = reading();
  assert.deepEqual(await Promise.all([read(), read()]), [1, 1]);
  assert.equal(state.asked, 1);
});

test('a reading is kept for a few minutes at most', async () => {
  const { state, read } = reading();
  await read();
  state.now = KEPT_FOR - 1;
  assert.equal(await read(), 1);
  state.now = KEPT_FOR;
  assert.equal(await read(), 2);
});

test('a reading that failed is not kept', async () => {
  const { state, read } = reading();
  state.fails = true;
  await assert.rejects(read());
  state.fails = false;
  assert.equal(await read(), 2);
});

test('a reading forgotten while it was asked is not kept', async () => {
  const { read } = reading();
  const asked = read();
  forget(['attributes']);
  assert.equal(await asked, 1);
  assert.equal(await read(), 2);
});

/** What running an operation that says `forgets` leaves of two readings, each read before and after: how often each was asked. */
async function askedAround(forgets: Operation<[], void>['forgets'], call: () => Promise<void> = async () => {}): Promise<{ attributes: number; prompts: number }> {
  const [attributes, prompts] = [reading('attributes'), reading('prompts')];
  await Promise.all([attributes.read(), prompts.read()]);
  await run(operation({ name: 'Tried', forgets, call })).catch(() => {});
  await Promise.all([attributes.read(), prompts.read()]);
  return { attributes: attributes.state.asked, prompts: prompts.state.asked };
}

const refused = async (): Promise<void> => {
  throw new Error('refused');
};

const RUNS: [string, Parameters<typeof askedAround>, { attributes: number; prompts: number }][] = [
  ['an operation that says nothing leaves what is kept', [undefined], { attributes: 1, prompts: 1 }],
  ['what an operation says it changes is forgotten, and only that', [['attributes']], { attributes: 2, prompts: 1 }],
  ['one that changes who is signed in or where forgets everything', ['everything'], { attributes: 2, prompts: 2 }],
  ['a refused operation forgets as well: it may have been done', [['prompts'], refused], { attributes: 1, prompts: 2 }],
];

for (const [title, given, expected] of RUNS) test(title, async () => assert.deepEqual(await askedAround(...given), expected));

test('run answers what the operation answers, given what it was given', async () => {
  assert.equal(await run(operation({ name: 'Added', call: async (a: number, b: number) => a + b }), 2, 3), 5);
});

/** Every operation object a file of web/api exports. */
const declared: { file: string; operation: Operation<unknown[], unknown> }[] = [];
for (const path of globSync(join(root, 'web/api/*.ts'))) {
  const exported = Object.values(await import(path) as Record<string, unknown>);
  for (const value of exported) if (value && typeof value === 'object' && 'call' in value) declared.push({ file: relative(root, path), operation: value as Operation<unknown[], unknown> });
}

/** The module of each operation of the specification, by its name. */
const moduleOf = new Map(globSync(join(root, 'specification/*/operations/*.yml')).map((path) => [basename(path, '.yml'), basename(join(path, '../..'))]));

/** One request that carries several operations of the specification, one per field sent: an operation of the browser with a name of its own. */
const SEVERAL: Record<string, string[]> = {
  ChangeOwnSettings: ['SetOwnName', 'SetSignature'],
  ChangeOrganizationSettings: ['RenameOrganization', 'ChooseWriting', 'SetOrganizationModel', 'SetOrganizationKey'],
};

test('an operation of the browser bears the name of an operation of the specification', () => {
  const unknown = declared.flatMap(({ file, operation: { name } }) => (SEVERAL[name] ?? [name]).filter((specified) => !moduleOf.has(specified)).map((specified) => `${file}: ${specified}`));
  assert.deepEqual(unknown, []);
  assert.ok(declared.length > 50, 'the operations of web/api were not found');
});

test('an operation of a module whose list the browser keeps forgets that list', () => {
  const keeping = declared.filter(({ operation: { name, forgets = [] } }) => {
    const module = moduleOf.get(name) as Kept;
    return ['attributes', 'prompts', 'mailboxes', 'rules'].includes(module) && forgets !== 'everything' && !forgets.includes(module);
  });
  assert.deepEqual(keeping.map(({ file, operation }) => `${file}: ${operation.name}`), []);
});

test('nothing calls an operation but run, and no page asks the server but through web/api', () => {
  const sources = globSync(join(root, 'web/**/*.ts')).map((path) => ({ file: relative(root, path), text: readFileSync(path, 'utf8') }));
  const calling = sources.filter(({ file, text }) => file !== 'web/operation.ts' && /\.call\(/.test(text));
  const asking = sources.filter(({ file, text }) => !file.startsWith('web/api') && /import \{[^}]*\bapi\b[^}]*\} from/.test(text));
  assert.deepEqual([...calling, ...asking].map(({ file }) => file), []);
});
