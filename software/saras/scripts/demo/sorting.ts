// What the demo organisation's administrator did of its mail before anyone looks: a topic and a
// priority given to the emails that speak of one, each conversation put in the step it says, a few
// of the mailbox's own sample emails too, and a reply begun, which waits as a draft.
// By hand, through the API, as in the interface: nothing sorts an email on its own (decision 0043).
import type { Call } from './api.ts';
import type { Conversation, Standing } from './conversation.ts';

/** The words an email speaks of a value with, by the name of the attribute and the place of the value among its values. */
const SPOKEN_OF: Record<string, string[][]> = {
  Topic: [['invoice', 'facture', 'budget'], ['quote', 'devis', 'pricing', 'proposal', 'proposition'], ['error', 'erreur', 'panne'], ['rendez-vous', 'call', 'dates', 'kick-off', 'supplier']],
  Priority: [['today', 'priorité', 'before friday']],
};

/** Where a few of the sample emails the mailbox starts with stand, by their subject; the others are still to sort. */
const SORTED: Record<string, Standing> = {
  'Devis pour une formation de deux jours': 'todo',
  'Pricing for ten more seats': 'todo',
  'The export shows an error since Monday': 'todo',
  // Settled on the phone and never answered by email: their turn all the same.
  'Could we move our call to next week?': 'sent',
  'Merci pour hier': 'none',
  'Ten things to read this week': 'ignored',
  'Les actus de la semaine': 'ignored',
  'Winter sale: 20% off paper and ink': 'ignored',
};

/** A reply a member began and left: it waits as a draft, with a passage still to complete. */
const BEGUN = {
  subject: 'Pricing for ten more seats',
  html: '<p>Hi Priya,</p><p>Yes: above thirty seats the price of a seat goes down to [price of a seat] a month. For ten more, that comes to [total] a month.</p><p>Shall I send the quote to you, or to whoever approves it?</p>',
};

/** Every email that holds a word, in any box. */
const holding = (word: string) => ({ all: { box: 'all', search: word } });

/** Gives the values of the attributes to the emails that speak of them, the first value last so that it is the one kept. */
async function giveAttributes(call: Call): Promise<void> {
  const attributes = await call<{ key: string; name: string }[]>('GET', '/attributes');
  for (const { key, name } of attributes) {
    for (const [place, words] of [...(SPOKEN_OF[name] ?? []).entries()].reverse()) {
      for (const word of words) await call('POST', `/emails/selection/attributes/${key}`, { selection: holding(word), value: String(place + 1) });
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

/** Sorts the mail of the demo: attributes, then each thread in its step, then the reply begun. */
export async function sortSome(call: Call, conversations: Conversation[]): Promise<void> {
  await giveAttributes(call);
  const idOf = await finder(call);
  const standings: [string, Standing | undefined][] = [...Object.entries(SORTED), ...conversations.map((c): [string, Standing | undefined] => [c.subject, c.standing])];
  for (const [subject, status] of standings) {
    if (status) await call('POST', `/emails/${idOf(subject)}/status`, { status });
  }
  await call('POST', `/emails/${idOf(BEGUN.subject)}/save-as-draft`, { html: BEGUN.html, to: [], cc: [] });
}
