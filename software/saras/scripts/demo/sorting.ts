// What the demo organisation's administrator did of the sample emails before anyone looks: a topic
// and a priority given to those that speak of one, and the requests for a price put in our camp.
// By hand, through the API, as in the interface: nothing sorts an email on its own (decision 0043).
import type { Call } from './api.ts';

/** The words an email speaks of a value with, by the name of the attribute and the place of the value among its values. */
const SPOKEN_OF: Record<string, string[][]> = {
  Topic: [['invoice', 'facture'], ['quote', 'devis', 'pricing'], ['error', 'panne'], ['rendez-vous', 'call', 'dates']],
  Priority: [['today', 'priorité', 'before friday']],
};

/** Every email that holds a word, in any box. */
const holding = (word: string) => ({ all: { box: 'all', search: word } });

/** Gives the values of the attributes to the emails that speak of them, the first value last so that it is the one kept; then puts the requests for a price in our camp. */
export async function sortSome(call: Call): Promise<void> {
  const attributes = await call<{ key: string; name: string }[]>('GET', '/attributes');
  for (const { key, name } of attributes) {
    for (const [place, words] of [...(SPOKEN_OF[name] ?? []).entries()].reverse()) {
      for (const word of words) await call('POST', `/emails/selection/attributes/${key}`, { selection: holding(word), value: String(place + 1) });
    }
  }
  for (const word of ['devis', 'pricing']) await call('POST', '/emails/selection/status', { selection: holding(word), status: 'todo' });
}
