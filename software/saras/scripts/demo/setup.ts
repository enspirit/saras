// What the demo organisation is given before anyone looks at it: an account, a few attributes
// and two boards. Everything goes through the API, as a person would do it in the interface.
// Its mailbox is not part of it: scripts/demo-mailbox.ts connects it, and sorts a few of its emails.
import { DEMO_ACCOUNT, caller } from './api.ts';
import type { Call } from './api.ts';

const TOPIC = {
  name: 'Topic', kind: 'choice',
  values: [{ label: 'Billing', color: 'orange' }, { label: 'Sales', color: 'blue' }, { label: 'Support', color: 'green' }, { label: 'Planning', color: 'purple' }],
};

/** The attributes, by their keys: a topic and who takes care of it, beside the priority the organisation started with. */
async function attributes(call: Call): Promise<{ topic: string; priority: string }> {
  const topic = await call('POST', '/attributes', TOPIC);
  await call('POST', '/attributes', { name: 'Who', kind: 'member' });
  const priority = (await call<{ key: string; name: string }[]>('GET', '/attributes')).find((attribute) => attribute.name === 'Priority')!;
  return { topic: topic.key ?? '', priority: priority.key };
}

/** Two boards: what is urgent (the first value of the priority), and what is about money (the first of the topic). */
async function boards(call: Call, { topic, priority }: { topic: string; priority: string }): Promise<void> {
  await call('POST', '/boards', { name: 'High priority', shared: true, mode: 'list', filter: { attributes: { status: ['sort', 'todo'], [priority]: ['1'] } } });
  await call('POST', '/boards', { name: 'Billing', shared: true, mode: 'list', filter: { attributes: { [topic]: ['1'] } } });
}

/** Sets the demo organisation up on a server where nobody has its address yet. */
export async function setUpDemo(url: string): Promise<void> {
  const call = caller(url);
  await call('POST', '/auth/signup', DEMO_ACCOUNT);
  await call('PUT', '/settings', { name: 'Alex Morgan', signature: 'Kind regards,\nAlex Morgan\nBrightwater Consulting' });
  await boards(call, await attributes(call));
}
