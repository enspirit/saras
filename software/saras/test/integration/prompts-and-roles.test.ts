// Prompts are the organisation's ways of replying: it starts with one and takes the ready-made
// ones it wants. Who maintains them, and how that role is handed over, is the operations suite's to say.
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createClient, installTemplates, signUp } from '../support/client.ts';
import { startStack } from '../support/stack.ts';
import type { Stack } from '../support/stack.ts';

interface PromptView {
  id: number;
  name: string;
}

let stack: Stack;
const me = createClient(() => stack.url); // who created the organisation
let prompts: PromptView[];

before(async () => {
  stack = await startStack();
  assert.equal((await signUp(me, 'bob@corp.example')).status, 201);
});
after(() => stack.stop());

test('an organisation starts with one prompt; each ready-made prompt can be added, once', async () => {
  prompts = (await me('GET', '/prompts')).body;
  assert.deepEqual(prompts.map((p) => p.name), ['Standard professional reply'], 'an organisation starts with one prompt');
  // The others are templates, added on demand; each can be added once.
  assert.equal((await me('GET', '/prompts/ready-made')).body.length, 4);
  await installTemplates(me);
  prompts = (await me('GET', '/prompts')).body;
  assert.equal(prompts.length, 5);
  assert.deepEqual((await me('GET', '/prompts/ready-made')).body, []);
});
