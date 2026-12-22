// The attributes an organisation may be furnished with beside "Stands in" (shared/furnishing.ts), named in its founder's
// language: what an email is, who takes it, how urgent it is, whom it is from and what it asks. Each is the organisation's
// own from then on, like any it makes: it can be renamed, given other values, and deleted (decision 0014).
import type { AttributeGiven, ValueColor } from '../../../shared/attribute.ts';
import type { FurnishedAttribute } from '../../../shared/furnishing.ts';

/** A choice, from its name and its values: each a label and its colour, in two words. */
const choice = (name: string, ...values: string[]): AttributeGiven => ({
  name,
  kind: 'choice',
  values: values.map((value) => ({ label: value.slice(value.indexOf(' ') + 1), color: value.slice(0, value.indexOf(' ')) as ValueColor })),
});

const FURNISHED: Record<string, Record<FurnishedAttribute, AttributeGiven>> = {
  en: {
    type: choice('Type', 'grey From a person', 'purple Newsletter', 'teal Receipt', 'sky Notification'),
    who: { name: 'Who', kind: 'member', values: [] },
    priority: choice('Priority', 'red High', 'grey Normal', 'blue Low'),
    relationship: choice('Relationship', 'green Client', 'yellow Prospect', 'orange Supplier'),
    category: choice('Category', 'sky Question', 'red Problem', 'purple Request', 'teal Billing'),
  },
  fr: {
    type: choice('Type', 'grey D’une personne', 'purple Newsletter', 'teal Reçu', 'sky Notification'),
    who: { name: 'Qui', kind: 'member', values: [] },
    priority: choice('Priorité', 'red Haute', 'grey Normale', 'blue Basse'),
    relationship: choice('Relation', 'green Client', 'yellow Prospect', 'orange Fournisseur'),
    category: choice('Catégorie', 'sky Question', 'red Problème', 'purple Demande', 'teal Facturation'),
  },
};

/** An attribute an organisation is furnished with, in this language; in English when we do not have it. */
export const furnishedAttribute = (attribute: FurnishedAttribute, language: string): AttributeGiven =>
  (FURNISHED[language] ?? FURNISHED[language.split('-')[0] ?? ''] ?? FURNISHED.en!)[attribute];

/** The attributes of its own an organisation starts with, in this language: a priority. */
export const firstAttributes = (language: string): AttributeGiven[] => [furnishedAttribute('priority', language)];
