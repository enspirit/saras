// The demos there are, each by the name of the seed of software/storage that holds its organisation
// (`S=demo-fr emb run demo`). `demo` is the one of threads of every shape, in English and in French,
// on top of the twenty sample emails of the mailbox: DESIGN.md says what to look at in it. `demo-en`
// and `demo-fr` are in one language from the first email to the last, to show saras to somebody.
import { CONVERSATIONS } from './conversations.ts';
import { ENGLISH } from './conversations/english.ts';
import { FRENCH } from './conversations/french.ts';
import type { Demo, Organisation } from './demo.ts';

const BRIGHTWATER: Organisation = {
  language: 'en', name: 'Brightwater Consulting',
  member: { name: 'Alex Morgan', signature: 'Kind regards,\nAlex Morgan\nBrightwater Consulting' },
  priority: 'Priority',
  topic: { name: 'Topic', kind: 'choice', values: [{ label: 'Billing', color: 'orange' }, { label: 'Sales', color: 'blue' }, { label: 'Support', color: 'green' }, { label: 'Planning', color: 'purple' }] },
  who: 'Who',
  boards: { urgent: 'High priority', firstTopic: 'Billing' },
};

const EAUVIVE: Organisation = {
  language: 'fr', name: 'Eauvive Conseil',
  member: { name: 'Camille Martin', signature: 'Bien cordialement,\nCamille Martin\nEauvive Conseil' },
  priority: 'Priorité',
  topic: { name: 'Sujet', kind: 'choice', values: [{ label: 'Facturation', color: 'orange' }, { label: 'Ventes', color: 'blue' }, { label: 'Support', color: 'green' }, { label: 'Planning', color: 'purple' }] },
  who: 'Qui',
  boards: { urgent: 'Priorité haute', firstTopic: 'Facturation' },
};

const EVERY_SHAPE: Demo = {
  organisation: BRIGHTWATER,
  conversations: CONVERSATIONS,
  samples: {
    sorted: {
      'Devis pour une formation de deux jours': 'todo',
      'Pricing for ten more seats': 'todo',
      'The export shows an error since Monday': 'todo',
      // Settled on the phone and never answered by email: their turn all the same.
      'Could we move our call to next week?': 'sent',
      'Merci pour hier': 'none',
      'Ten things to read this week': 'ignored',
      'Les actus de la semaine': 'ignored',
      'Winter sale: 20% off paper and ink': 'ignored',
    },
    spokenOf: {
      topic: [['invoice', 'facture', 'budget'], ['quote', 'devis', 'pricing', 'proposal', 'proposition'], ['error', 'erreur', 'panne'], ['rendez-vous', 'call', 'dates', 'kick-off', 'supplier']],
      priority: [['today', 'priorité', 'before friday']],
    },
  },
  begun: {
    subject: 'Pricing for ten more seats',
    html: '<p>Hi Priya,</p><p>Yes: above thirty seats the price of a seat goes down to [price of a seat] a month. For ten more, that comes to [total] a month.</p><p>Shall I send the quote to you, or to whoever approves it?</p>',
  },
};

const IN_ENGLISH: Demo = {
  organisation: BRIGHTWATER,
  conversations: ENGLISH,
  begun: {
    subject: 'Signed quote needed before Friday',
    html: '<p>Hello Claire,</p><p>Here is the final quote, with the two extra sessions: [total] for the five sessions. It is valid until the end of the month.</p><p>Shall I send a copy to your board’s secretary as well?</p>',
  },
};

const IN_FRENCH: Demo = {
  organisation: EAUVIVE,
  conversations: FRENCH,
  begun: {
    subject: 'Devis signé à recevoir avant vendredi',
    html: '<p>Bonjour Madame Fontaine,</p><p>Voici le devis définitif, avec les deux séances supplémentaires : [total] pour les cinq séances. Il est valable jusqu’à la fin du mois.</p><p>Souhaitez-vous que j’en envoie aussi une copie au secrétariat de votre conseil ?</p>',
  },
};

export const DEMOS: Record<string, Demo> = { demo: EVERY_SHAPE, 'demo-en': IN_ENGLISH, 'demo-fr': IN_FRENCH };

/** The demo a script was asked for, by the name of its seed: the one of every shape when it was given no name. A name no demo has stops the script. */
export function demoAsked(name = process.argv[3] || 'demo'): Demo {
  const demo = DEMOS[name];
  if (demo) return demo;
  console.error(`There is no demo “${name}”: ${Object.keys(DEMOS).join(', ')}.`);
  process.exit(2);
}
