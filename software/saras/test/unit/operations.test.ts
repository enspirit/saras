// The operations of the specification and the operation objects of the domain are the same, by
// their names; and an operation is run, never called. Run alone with
//   node --test test/unit/operations.test.ts
import assert from 'node:assert/strict';
import { globSync, readFileSync } from 'node:fs';
import { basename, join, relative } from 'node:path';
import { test } from 'node:test';
import type { TransactionPolicy } from '../../src/domain/operation.ts';

const root = join(import.meta.dirname, '../..');
const domain = join(root, 'src/domain');

/** What the specification names an operation: its file, in the module's `operations/`. */
const specified = globSync(join(root, 'specification/*/operations/*.yml')).map((path) => basename(path, '.yml')).sort();

/** Specified, and performed by the object of another: the same operation, given something else. */
const PERFORMED_BY: Record<string, string> = { AddReadyMadePrompt: 'CreatePrompt', RemoveOrganizationKey: 'SetOrganizationKey' };

/** Objects the specification does not hold yet: it leaves the second factor and the sign-in at a host to the integration tests. */
const NOT_SPECIFIED = ['BeginHostSignIn', 'ConnectMailboxByHostSignIn', 'GiveSecondFactor', 'ResetSecondFactor'];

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

test('every operation of the specification is an operation object of the domain, of that name', () => {
  const missing = specified.filter((name) => !names.includes(PERFORMED_BY[name] ?? name));
  assert.deepEqual(missing, []);
  assert.ok(specified.length > 60, 'the specification was read');
});

test('every operation object bears the name of an operation of the specification, and no two the same', () => {
  assert.deepEqual(names.filter((name) => !specified.includes(name)), NOT_SPECIFIED);
  assert.deepEqual(names.filter((name, i) => names[i - 1] === name), []);
});

test('an operation says before_call or within_call, and nothing else', () => {
  const odd = declared.filter(({ transactionPolicy }) => !['before_call', 'within_call'].includes(transactionPolicy));
  assert.deepEqual(odd, []);
});

test('nothing calls an operation but the runner', () => {
  const callers = globSync(join(root, 'src/**/*.ts')).filter((path) => path !== join(domain, 'operation.ts') && /\.call\(/.test(readFileSync(path, 'utf8')));
  assert.deepEqual(callers.map((path) => relative(root, path)), []);
});

test('the state and what members read run statements on what they are given: neither opens a transaction', () => {
  const opening = globSync(join(domain, '{state,observations}/*.ts')).filter((path) => /\.transaction\(|import type \{[^}]*\bDb\b/.test(readFileSync(path, 'utf8')));
  assert.deepEqual(opening.map((path) => relative(root, path)), []);
});
