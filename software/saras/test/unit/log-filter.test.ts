// Filtering the log of the server (decision 0062): by level, where a started line is trace and an ended line
// debug, and by category, the first word of an event: `LOG_EVENTS=state` keeps the database accesses alone.
import assert from 'node:assert/strict';
import test from 'node:test';
import { span } from '../../src/tooling/events.ts';
import { log, startLogging } from '../../src/tooling/log.ts';

const written = (level: 'trace' | 'debug' | 'info', events: string[], body: () => Promise<void> | void): Promise<Record<string, unknown>[]> => {
  const lines: Record<string, unknown>[] = [];
  startLogging(level, (line) => lines.push(JSON.parse(line)), { events });
  return Promise.resolve(body()).then(() => lines);
};

test('a span says its start at trace and its end at debug: at debug, only the end', async () => {
  const lines = await written('debug', [], () => span('operation', { operation: 'FetchMailbox' }, async () => {}));
  assert.deepEqual(lines.map((line) => [line.level, line.msg, line.category]), [['debug', 'operation.ended', 'operation']]);
});

test('at trace, the start and the end are both written', async () => {
  const lines = await written('trace', [], () => span('job', { job: 'fetch-mailboxes' }, async () => {}));
  assert.deepEqual(lines.map((line) => [line.level, line.msg]), [['trace', 'job.started'], ['debug', 'job.ended']]);
});

test('LOG_EVENTS keeps the categories asked for, and only them', async () => {
  const lines = await written('trace', ['state'], () => {
    log.trace('state.read', { tables: 'accounts' });
    log.debug('operation.ended', { outcome: 'ok' });
    log.trace('state.changed', { tables: 'folder_marks' });
  });
  assert.deepEqual(lines.map((line) => line.msg), ['state.read', 'state.changed']);
});
