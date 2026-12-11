// The interval of a job as the log says it (tooling/clock.ts, decision 0062): what a reader can follow.
import assert from 'node:assert/strict';
import test from 'node:test';
import { intervalOf } from '../../src/tooling/clock.ts';

test('an interval reads in hours, minutes or seconds, whichever it is a whole number of', () => {
  assert.deepEqual([3_600, 600, 15, 90, 7_200].map(intervalOf), ['1 h', '10 min', '15 s', '90 s', '2 h']);
});
