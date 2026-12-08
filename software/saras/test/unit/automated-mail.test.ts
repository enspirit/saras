// Sorting by rules: plainly automated mail is set aside from its headers alone, before anyone
// or anything else looks at it. The rule is written in Elo, like any rule an organisation writes.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { STATUS } from '../../shared/attribute.ts';
import type { Attribute } from '../../shared/attribute.ts';
import { STATUS_VALUES } from '../../src/domain/attributes/computations/attributes.ts';
import { DEFAULT_STATUS_RULE } from '../../src/domain/attributes/computations/default-rules.ts';
import { NEW_THREAD } from '../../src/domain/model/email.ts';
import type { IncomingEmail } from '../../src/domain/model/email.ts';
import { ruled, sortByRules } from '../../src/domain/sorting/sort-by-rules.ts';
import { email } from '../support/email-from-claire.ts';

const standsIn: Attribute = { key: STATUS, name: 'Stands in', kind: 'choice', values: STATUS_VALUES, decidedBy: 'elo', elo: DEFAULT_STATUS_RULE, system: true };
const rules = ruled([standsIn]);
const own = 'me@corp.example';
const incoming = (over: Partial<IncomingEmail>): IncomingEmail => ({ providerId: '1', threadId: null, attachments: [], bodyHtml: '', ...email, headers: {}, answered: false, ...over });
const standing = (over: Partial<IncomingEmail> = {}) => sortByRules(rules, incoming(over), own, NEW_THREAD);

test('the rule "Stands in" starts with sets automated mail aside; the rest is to handle', () => {
  assert.equal(standing().status, 'sort', 'a person writing: the rule says nothing, so it is to sort'); 
  assert.equal(standing({ fromAddr: 'no-reply@shop.example' }).status, 'none');
  assert.equal(standing({ fromAddr: 'notifications@github.example' }).status, 'none');
  assert.equal(standing({ headers: { listUnsubscribe: '<mailto:x>' } }).status, 'none');
  assert.equal(standing({ headers: { autoSubmitted: 'auto-replied' } }).status, 'none');
  assert.equal(standing({ headers: { autoSubmitted: 'no' } }).status, 'sort');
  assert.equal(standing({ fromAddr: 'ME@corp.example' }).status, 'none');
  assert.equal(standing({ answered: true }).status, 'none');
  // "reply" inside a normal name must not match
  assert.equal(standing({ fromAddr: 'replyman@corp.example' }).status, 'sort');
});

test('what the rule decides is recorded as the rule\'s, with its reason as a code the interface translates', () => {
  const newsletter = standing({ headers: { listId: 'news.example' } });
  assert.deepEqual([newsletter.status, newsletter.source, newsletter.reason], ['none', 'rule', 'code:triage.newsletter']);
  assert.deepEqual([standing().source, standing().reason, standing().attributes], ['none', '', {}], 'to handle, and nobody decided so; no rule spoke of any attribute');
});
