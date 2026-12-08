// The operations and the observations of the specification, and the operation objects of the
// domain, are the same by their names; each is in the area of its module, in a file named after it,
// and so are the state and the computations: the domain is cut as the specification is. An
// operation is run, never called, and its clauses are the specification's to say. Run alone with
//   node --test test/unit/operations.test.ts
import assert from 'node:assert/strict';
import { globSync, readFileSync } from 'node:fs';
import { basename, join, relative } from 'node:path';
import { test } from 'node:test';
import type { TransactionPolicy } from '../../src/domain/operation.ts';

const root = join(import.meta.dirname, '../..');
const domain = join(root, 'src/domain');

/** What the specification names: a file, in the `operations/` or the `observations/` of its module. */
const namedIn = (kind: string): { name: string; module: string }[] =>
  globSync(join(root, `specification/*/${kind}/*.yml`)).map((path) => ({ name: basename(path, '.yml'), module: basename(join(path, '../..')) }));
const located = [...namedIn('operations'), ...namedIn('observations')];
const specified = located.map(({ name }) => name).sort();

/** The modules of the specification: those that say an operation, an observation or a state. */
const modules = [...new Set(globSync(join(root, 'specification/*/{operations,observations,state.yml}')).map((path) => basename(join(path, '..'))))].sort();

/** What is shared by the areas, and is none: the rows as they are kept. */
const SHARED = ['model'];

/** What an area holds besides its operations and observations: what its module keeps, and its pure decisions. */
const WITHIN = ['computations', 'state'];

/** Specified, and performed by the object of another: the same operation, given something else. */
const PERFORMED_BY: Record<string, string> = { AddReadyMadePrompt: 'CreatePrompt', RemoveOrganizationKey: 'SetOrganizationKey' };

/** Objects the specification does not hold yet: it leaves the second factor, the sign-in at a host and the files attached to the integration tests. */
const NOT_SPECIFIED = ['BeginHostSignIn', 'ConnectMailboxByHostSignIn', 'GiveSecondFactor', 'ReadAttachedFile', 'ResetSecondFactor'];

/** The file an operation named so is in, when it is named after it: `ReadEmailsOfBoard` in `read-emails-of-board.ts`. */
const fileNamedAfter = (name: string): string => `${name.replace(/(?!^)[A-Z]/g, (capital) => `-${capital}`).toLowerCase()}.ts`;

interface Declared {
  name: string;
  transactionPolicy: TransactionPolicy;
  file: string;
}

const isAnOperation = (value: unknown): value is Omit<Declared, 'file'> =>
  typeof value === 'object' && value !== null && typeof (value as { call?: unknown }).call === 'function' && 'transactionPolicy' in value;

/** Every operation object a file of the domain exports. */
async function declaredIn(path: string): Promise<Declared[]> {
  const exported: Record<string, unknown> = await import(path);
  return Object.values(exported).filter(isAnOperation).map(({ name, transactionPolicy }) => ({ name, transactionPolicy, file: relative(root, path) }));
}

const declared = (await Promise.all(globSync(join(domain, '*/*.ts')).map(declaredIn))).flat();
const names = declared.map((operation) => operation.name).sort();

test('every operation and every observation of the specification is an operation object of the domain, of that name', () => {
  const missing = specified.filter((name) => !names.includes(PERFORMED_BY[name] ?? name));
  assert.deepEqual(missing, []);
  assert.ok(specified.length > 80, 'the specification was read');
});

test('every operation object bears the name of an operation or an observation of the specification, and no two the same', () => {
  assert.deepEqual(names.filter((name) => !specified.includes(name)), NOT_SPECIFIED);
  assert.deepEqual(names.filter((name, i) => names[i - 1] === name), []);
});

test('an operation and an observation are in the area of their module, in a file named after them', () => {
  const own = located.filter(({ name }) => !PERFORMED_BY[name]);
  const elsewhere = own.filter(({ name, module }) => declared.find((operation) => operation.name === name)?.file !== join('src/domain', module, fileNamedAfter(name)));
  assert.deepEqual(elsewhere, []);
});

test('the clauses of an operation are said once, by its specification: a file heads them only for one the specification does not hold yet', () => {
  const unspecified = declared.filter(({ name }) => NOT_SPECIFIED.includes(name)).map(({ file }) => file);
  const heading = globSync(join(domain, '*/*.ts')).filter((path) => /^\/\/\s{2,}(DomPre|DomPost|ReqPre|ReqPost|ReqTrig)\b/m.test(readFileSync(path, 'utf8')));
  assert.deepEqual(heading.map((path) => relative(root, path)).sort(), [...new Set(unspecified)].sort());
});

test('the areas of the domain are the modules of the specification, and what they share', () => {
  const areas = globSync(join(domain, '*/')).map((path) => basename(path)).sort();
  assert.deepEqual(areas, [...modules, ...SHARED].sort());
});

test('an area holds its operations, its state and its computations, and no other folder', () => {
  const folders = globSync(join(domain, '*/*/')).map((path) => relative(domain, path));
  assert.deepEqual(folders.filter((path) => !WITHIN.includes(basename(path)) || SHARED.includes(path.split('/')[0]!)), []);
});

test('a computation decides and does nothing: it reads no state, runs no operation, reaches nothing and waits for nothing', () => {
  const computations = globSync(join(domain, '*/computations/*.ts'));
  const impure = computations.filter((path) => /\/state\/|operation\.ts|tooling\/(db|mail|llm)|\basync\b|\bawait\b/.test(readFileSync(path, 'utf8')));
  assert.deepEqual(impure.map((path) => relative(root, path)), []);
  assert.ok(computations.length > 20, 'the computations were read');
});

test('a state is kept by the module that declares it: no area holds a state whose module declares none', () => {
  const declaring = globSync(join(root, 'specification/*/state.yml')).map((path) => basename(join(path, '..'))).sort();
  const keeping = globSync(join(domain, '*/state/')).map((path) => basename(join(path, '..'))).sort();
  assert.deepEqual(keeping, declaring);
});

test('an operation says before_call or within_call, and nothing else', () => {
  const odd = declared.filter(({ transactionPolicy }) => !['before_call', 'within_call'].includes(transactionPolicy));
  assert.deepEqual(odd, []);
});

test('nothing calls an operation but the runner', () => {
  const callers = globSync(join(root, 'src/**/*.ts')).filter((path) => path !== join(domain, 'operation.ts') && /\.call\(/.test(readFileSync(path, 'utf8')));
  assert.deepEqual(callers.map((path) => relative(root, path)), []);
});

test('the state runs statements on what it is given: it opens no transaction', () => {
  const state = globSync(join(domain, '*/state/*.ts'));
  const opening = state.filter((path) => /\.transaction\(|import type \{[^}]*\bDb\b/.test(readFileSync(path, 'utf8')));
  assert.deepEqual(opening.map((path) => relative(root, path)), []);
  assert.ok(state.length > 10, 'the state was read');
});
