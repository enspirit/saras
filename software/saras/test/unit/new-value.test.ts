// A value typed where one is chosen, on a conversation or in the dialog of a rule: what the attribute is given then.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Attribute, ValueGiven } from '../../shared/attribute.ts';

/** The interface is typed against a browser, which these tests are not: its module is loaded by its path. */
const { valueSaid, withValue } = (await import(new URL('../../web/pages/new-value.ts', import.meta.url).href)) as {
  valueSaid: (attribute: Attribute, label: string) => { key: string } | undefined;
  withValue: (attribute: Attribute, label: string) => ValueGiven[];
};

const topic: Attribute = { key: '1002', name: 'Topic', kind: 'choice', system: false, values: [{ key: '2', label: 'Sales', color: 'red' }, { key: '5', label: 'Été', color: 'grey' }] };

test('a value typed comes last, in the first colour none has, and the others keep their keys and colours', () => {
  assert.deepEqual(withValue(topic, 'Support'), [{ key: '2', label: 'Sales', color: 'red' }, { key: '5', label: 'Été', color: 'grey' }, { label: 'Support', color: 'orange' }]);
});

const CASES: [string, string | undefined][] = [['sales', '2'], ['ÉTÉ', '5'], ['Sale', undefined], ['Support', undefined]];
for (const [typed, key] of CASES) test(`"${typed}" typed is ${key ? `the value ${key}, there already` : 'a value to add'}`, () => assert.equal(valueSaid(topic, typed)?.key, key));
