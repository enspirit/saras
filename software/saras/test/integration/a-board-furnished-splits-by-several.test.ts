// The boards a furnishing gives (decision 0144) split by what has two values at least: in an organisation of one member, who
// takes an email says nothing, and the work splits by the category when it is asked, by nothing otherwise.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createClient, signUp } from '../support/client.ts';
import type { ApiClient } from '../support/client.ts';
import { startStack } from '../support/stack.ts';

interface Kept { name: string; split?: { attribute: string } | null }
interface Named { key: string; name: string }

/** What each board of the organisation splits by, by the name of the attribute; nothing when it does not split. */
async function splits(me: ApiClient): Promise<Record<string, string | undefined>> {
  const attributes = (await me('GET', '/attributes')).body as Named[];
  const boards = (await me('GET', '/boards')).body as Kept[];
  return Object.fromEntries(boards.map(({ name, split }) => [name, attributes.find(({ key }) => key === split?.attribute)?.name]));
}

test('alone, the work is not split by who takes an email: by the category when asked, by nothing otherwise', async () => {
  const stack = await startStack();
  const me = createClient(() => stack.url);
  try {
    assert.equal((await signUp(me, 'bob@corp.example', 'Corp')).status, 201);
    assert.equal((await me('POST', '/organization/furnishing', { workflow: 'desk', attributes: ['type', 'who'], split: 'who' })).status, 200);
    assert.deepEqual(await splits(me), { Work: undefined, 'Set aside': 'Type' });
    assert.equal((await me('POST', '/organization/reset', {})).status, 200);
    assert.equal((await me('POST', '/organization/furnishing', { workflow: 'desk', attributes: ['type', 'who', 'category'], split: 'who' })).status, 200);
    assert.deepEqual(await splits(me), { Work: 'Category', 'Set aside': 'Type' });
    assert.equal((await me('POST', '/organization/reset', {})).status, 200);
    assert.equal((await me('POST', '/organization/furnishing', { workflow: 'desk', attributes: ['who'], split: 'who' })).status, 200);
    assert.deepEqual(await splits(me), {});
  } finally {
    await stack.stop();
  }
});
