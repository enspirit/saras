// The names of identifiers in the logs, for development (tooling/names.ts, decision 0062): the same number is
// always the same name, and a line shows names only where the server was asked for them.
import assert from 'node:assert/strict';
import test from 'node:test';
import { nameOf } from '../../src/tooling/names.ts';
import { about, log, startLogging } from '../../src/tooling/log.ts';

test('a value of a kind is always the same two words, and two kinds of one value are told apart', () => {
  assert.equal(nameOf('mailbox', 7), nameOf('mailbox', 7));
  assert.match(nameOf('mailbox', 7), /^[a-z]+-[a-z]+$/);
  assert.notEqual(nameOf('mailbox', 7), nameOf('thread', 7));
});

test('with names on, a line shows its identifiers by name, lists included; without, by number', () => {
  const lines: Record<string, unknown>[] = [];
  startLogging('debug', (line) => lines.push(JSON.parse(line)), { names: true });
  about({ mailbox: 7, run: '3f2c8a10-0000-4000-8000-000000000000' }, () => log.info('emails.kept', { kept: 2, thread: 12, threads: [12, 13] }));
  assert.deepEqual(lines[0], {
    time: lines[0]!.time,
    level: 'info',
    msg: 'emails.kept',
    category: 'emails',
    mailbox: nameOf('mailbox', 7),
    run: nameOf('run', '3f2c8a10-0000-4000-8000-000000000000'),
    kept: 2,
    thread: nameOf('thread', 12),
    threads: [nameOf('thread', 12), nameOf('thread', 13)],
  });
  startLogging('debug', (line) => lines.push(JSON.parse(line)));
  about({ mailbox: 7 }, () => log.info('emails.kept', { kept: 2 }));
  assert.equal(lines[1]!.mailbox, 7);
});
