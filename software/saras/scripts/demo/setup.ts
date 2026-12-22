// What the organisation of a demo is given before anyone looks at it: an account, a few attributes
// and two boards, in its language. Everything goes through the API, as a person would do it in the interface.
// Its mailbox is not part of it: scripts/demo-mailbox.ts connects it, and sorts a few of its emails.
import { DEMO_ACCOUNT, caller } from './api.ts';
import type { Call } from './api.ts';
import type { Organisation } from './demo.ts';

/** The attributes, by their keys: a topic and who takes care of it, beside the priority the organisation was furnished with. */
async function attributes(call: Call, { topic, who, priority }: Organisation): Promise<{ topic: string; priority: string }> {
  const made = await call('POST', '/attributes', topic);
  await call('POST', '/attributes', { name: who, kind: 'member' });
  const started = (await call<{ key: string; name: string }[]>('GET', '/attributes')).find((attribute) => attribute.name === priority)!;
  return { topic: made.key ?? '', priority: started.key };
}

/** Two boards: what is urgent (the first value of the priority), and what is about money (the first of the topic). */
async function boards(call: Call, { urgent, firstTopic }: Organisation['boards'], { topic, priority }: { topic: string; priority: string }): Promise<void> {
  await call('POST', '/boards', { name: urgent, shared: true, mode: 'list', filter: { attributes: { status: ['sort', 'ours'], [priority]: ['1'] } } });
  await call('POST', '/boards', { name: firstTopic, shared: true, mode: 'list', filter: { attributes: { [topic]: ['1'] } } });
}

/** Sets the organisation of a demo up on a server where nobody has its address yet. */
export async function setUpDemo(url: string, organisation: Organisation): Promise<void> {
  const call = caller(url);
  await call('POST', '/auth/signup', { ...DEMO_ACCOUNT, organization: organisation.name, language: organisation.language });
  await call('POST', '/organization/furnishing', { workflow: 'camps', attributes: ['priority'] });
  await call('PUT', '/settings', organisation.member);
  await boards(call, organisation.boards, await attributes(call, organisation));
}
