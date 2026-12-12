// What the administrator of a demo did of its mail before anyone looks: a topic and a priority
// given to the conversations that say theirs and to the sample emails that speak of one, each
// conversation put in the step it says, a few of the mailbox's own sample emails too, and a reply
// begun, which waits as a draft.
// By hand, through the API, as in the interface: nothing sorts an email on its own (decision 0043).
import type { Call } from './api.ts';
import type { Demo, Samples } from './demo.ts';
import { writeSome } from './writing.ts';

/** The attributes of the organisation a demo gives values of, by their keys. */
interface Keys {
  topic: string;
  priority: string;
}

/** The keys of the topic and of the priority, found by the names the organisation gave them. */
async function keysOf(call: Call, { topic, priority }: Demo['organisation']): Promise<Keys> {
  const attributes = await call<{ key: string; name: string }[]>('GET', '/attributes');
  const keyOf = (name: string): string => attributes.find((attribute) => attribute.name === name)!.key;
  return { topic: keyOf(topic.name), priority: keyOf(priority) };
}

/** Every email that holds a word, in any box. */
const holding = (word: string) => ({ all: { box: 'all', search: word } });

/** Gives the values of the attributes to the emails that speak of them, the first value last so that it is the one kept. */
async function giveBySpeech(call: Call, keys: Keys, { spokenOf }: Samples): Promise<void> {
  for (const name of ['priority', 'topic'] as const) {
    for (const [place, words] of [...spokenOf[name].entries()].reverse()) {
      for (const word of words) await call('POST', `/emails/selection/attributes/${keys[name]}`, { selection: holding(word), value: String(place + 1) });
    }
  }
}

/** A subject without what a reply puts before it. */
const bare = (subject: string): string => subject.replace(/^re\s*:\s*/i, '').trim();

/** Finds an email received by the subject of its conversation, among those the organisation holds. A demo that lacks one of its emails is not the demo: it stops. */
async function finder(call: Call): Promise<(subject: string) => number> {
  const { emails } = await call<{ emails: { id: number; subject: string }[] }>('GET', '/emails?box=all');
  return (subject) => {
    const found = emails.find((email) => bare(email.subject) === subject);
    if (!found) throw new Error(`the demo has no email about “${subject}”`);
    return found.id;
  };
}

/** Sorts the mail of a demo: attributes, then each thread in its step, then the reply begun and what was written from the mailbox `mailboxId`. */
export async function sortSome(call: Call, { organisation, conversations, samples, begun, written }: Demo, mailboxId: number): Promise<void> {
  const keys = await keysOf(call, organisation);
  if (samples) await giveBySpeech(call, keys, samples);
  const idOf = await finder(call);
  for (const { subject, topic, priority } of conversations) {
    if (topic) await call('PUT', `/emails/${idOf(subject)}/attributes/${keys.topic}`, { value: String(topic) });
    if (priority) await call('PUT', `/emails/${idOf(subject)}/attributes/${keys.priority}`, { value: String(priority) });
  }
  for (const [subject, status] of [...Object.entries(samples?.sorted ?? {}), ...conversations.map((c) => [c.subject, c.standing] as const)]) {
    if (status) await call('POST', `/emails/${idOf(subject)}/status`, { status });
  }
  await call('POST', `/emails/${idOf(begun.subject)}/save-as-draft`, { html: begun.html, to: [], cc: [] });
  await writeSome(call, written, { replyTo: idOf(begun.subject), mailboxId, topicKey: keys.topic });
}
