// A sorting line may answer any email of theirs (decision 0103): a thread it starts, whatever its first email answers, a reply it
// joins, wherever the thread stands, and a thread to sort when the rule is applied now, a member's reply in it or not. Tables of
// cases, no mock.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { StepKey } from '../../shared/workflow.ts';
import type { Joining } from '../../src/domain/emails/computations/threads.ts';
import { givenOnReply } from '../../src/domain/rules/computations/replied.ts';
import { SORTING, saidBy } from '../../src/domain/rules/computations/rules.ts';
import type { Asked, RuleEvent } from '../../src/domain/rules/computations/rules.ts';
import { byDomain, mayAnswer, mayBeConditions, mayGive } from '../../src/domain/rules/computations/sorting-lines.ts';
import type { Line } from '../../src/domain/rules/computations/sorting-lines.ts';

const line = (id: number, said: Partial<Line>): Line => ({ id, pattern: 'promo@shop.example', subject: null, newsletter: false, on: 'email', standingIn: null, afterDays: null, afterHours: null, effect: null, having: null, mailbox: null, gives: { status: 'ignored' }, ...said });
const BACK = line(1, { pattern: null, on: 'reply', standingIn: ['done', 'sink'], gives: { status: 'sort' } });
const DROP = line(2, {});

test('a line on any email names no step, and speaks of something', () => {
  const answered = mayAnswer({ on: 'email' });
  assert.deepEqual(answered.ok && answered.value, { on: 'email', standingIn: null, afterDays: null, afterHours: null, effect: null });
  const inSteps = mayAnswer({ on: 'email', standingIn: ['none'] });
  assert.equal(inSteps.ok || inSteps.refusal.problem.code, 'rules.invalidSteps');
  const nothing = mayBeConditions({ on: 'email' });
  assert.equal(nothing.ok || nothing.refusal.problem.code, 'rules.speaksOfNothing');
  const who = mayBeConditions({ on: 'email', pattern: 'Promo@Shop.example' });
  assert.deepEqual(who.ok && [who.value.pattern, who.value.on], ['promo@shop.example', 'email']);
});

test('a line on any email may give any step, to sort included', () => assert.equal(mayGive({ status: 'sort' }, [], 'email').ok, true));

const asked = (said: Partial<Asked>): Asked => ({ mailbox: 7, status: 'sort', fromAddr: 'promo@shop.example', subject: 'Re: Sale', newsletter: false, us: false, answers: false, written: false, ...said });
const START = line(3, { on: 'start', gives: { status: 'todo' } });

const started: [string, RuleEvent, Partial<Asked>, Line[], StepKey | undefined][] = [
  ['a thread it starts', 'started', {}, [DROP], 'ignored'],
  ['a thread it starts whose first email answers one saras does not hold', 'started', { answers: true }, [DROP], 'ignored'],
  ['where a line on a thread that starts says nothing of it', 'started', { answers: true }, [START], undefined],
  ['a line on a thread that starts, for the same sender, speaks before', 'started', {}, [DROP, START], 'todo'],
  ['applied now, to a thread to sort a member wrote a reply in', 'requested', { written: true }, [DROP], 'ignored'],
  ['but not to a thread we began', 'requested', { us: true }, [DROP], undefined],
  ['nor to one that stands elsewhere than to sort', 'requested', { status: 'todo' }, [DROP], undefined],
  ['of another sender, nothing', 'started', { fromAddr: 'ann@client.example' }, [DROP], undefined],
];
for (const [what, event, said, lines, expected] of started) {
  test(`a line on any email, ${what}: ${expected ?? 'nothing'}`, () => assert.equal(saidBy(SORTING, event, asked(said), byDomain(lines))?.status, expected));
}

const reply = (fromAddr: string): Joining => ({ thread: 10, fromAddr, subject: 'Re: Sale' });
const held = (status: StepKey) => [{ id: 10, status, statusRule: null, values: {} }];

const replied: [string, Line[], StepKey, string, StepKey | undefined][] = [
  ['the sender who writes again in an archived thread leaves it archived, whatever a line on a reply says', [BACK, DROP], 'ignored', 'promo@shop.example', undefined],
  ['and in a solved one, it is archived, not put back to sort', [BACK, DROP], 'none', 'promo@shop.example', 'ignored'],
  ['in a thread in our camp, which no line on a reply names, it is archived', [BACK, DROP], 'todo', 'promo@shop.example', 'ignored'],
  ['anyone else who answers in a solved thread puts it back to sort', [BACK, DROP], 'none', 'ann@client.example', 'sort'],
  ['a line on a reply for the same sender, in this step, speaks before', [DROP, line(4, { on: 'reply', standingIn: ['none'], gives: { status: 'todo' } })], 'none', 'promo@shop.example', 'todo'],
];
for (const [what, lines, status, from, expected] of replied) {
  test(`at a fetch: ${what}`, () => assert.equal(givenOnReply(7, [reply(from)], held(status), byDomain(lines))[0]?.next.status, expected));
}
