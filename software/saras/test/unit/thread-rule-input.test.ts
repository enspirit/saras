// What a rule of "Stands in" reads of the thread an email is in: its step, whether a member replied, how many emails it holds.
// A table of cases: each rule is compiled as an organisation writes it, and run on the email as saras gives it to a rule.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { EMAIL_FOR_RULES } from '../../shared/attribute.ts';
import { emailForRules } from '../../src/domain/attributes/computations/attributes.ts';
import { compileRule } from '../../src/tooling/elo.ts';
import type { ThreadSeen } from '../../src/domain/model/email.ts';
import { email } from '../support/email-from-claire.ts';

const RULE = `if _.thread.replied then 'sent' else if _.thread.messages > 1 then 'todo' else null`;

const cases: [string, ThreadSeen, string | null][] = [
  ['a thread a member replied in, since its newest email, is the replied one', { status: 'todo', replied: true, messages: 3 }, 'sent'],
  ['a thread with a message before this one is judged by the rule as it stands', { status: 'none', replied: false, messages: 2 }, 'todo'],
  ['a new thread says nothing, and is left to the first step', { status: '', replied: false, messages: 1 }, null],
];

const rule = compileRule(RULE, EMAIL_FOR_RULES);
for (const [what, thread, expected] of cases) {
  test(`${what}`, () => {
    const input = emailForRules({ providerId: '1', threadId: null, attachments: [], bodyHtml: '', ...email, headers: {}, answered: false }, 'me@corp.example', thread);
    assert.equal(rule.run(input), expected);
  });
}
