// The blanks saras fills by itself in a ready reply (decision 0087): words in square brackets that name
// what the composer knows already, in the language of who writes or in the default one (English). Any
// other blank is asked when the reply is used.

import { inLanguagesLoaded, locale, t } from '../i18n.ts';
import { me } from '../session.ts';

/** What a blank that fills itself is filled with. */
export type KnownBlank = 'firstName' | 'name' | 'email' | 'subject' | 'myFirstName' | 'myName' | 'myEmail' | 'organisation' | 'today';

/** What saras knows of the email answered, of who writes and of the day; what it does not know is empty. */
export type Known = Record<KnownBlank, string>;

/** Each blank that fills itself: the words it is written with (a list, comma-separated, in each language), and what it says it is. */
export const KNOWN_BLANKS: { key: KnownBlank; words: string; says: string }[] = [
  { key: 'firstName', words: 'prompts.blankWords.firstName', says: 'prompts.blank.firstName' },
  { key: 'name', words: 'prompts.blankWords.name', says: 'prompts.blank.name' },
  { key: 'email', words: 'prompts.blankWords.email', says: 'prompts.blank.email' },
  { key: 'subject', words: 'prompts.blankWords.subject', says: 'prompts.blank.subject' },
  { key: 'myFirstName', words: 'prompts.blankWords.myFirstName', says: 'prompts.blank.myFirstName' },
  { key: 'myName', words: 'prompts.blankWords.myName', says: 'prompts.blank.myName' },
  { key: 'myEmail', words: 'prompts.blankWords.myEmail', says: 'prompts.blank.myEmail' },
  { key: 'organisation', words: 'prompts.blankWords.organisation', says: 'prompts.blank.organisation' },
  { key: 'today', words: 'prompts.blankWords.today', says: 'prompts.blank.today' },
];

const wordsOf = (said: string): string[] => said.split(',').map((word) => word.trim().toLowerCase()).filter(Boolean);

/** What a blank names, by its words in the language of who writes or in the default one: none when saras does not know it. */
const named = (word: string): KnownBlank | undefined =>
  KNOWN_BLANKS.find(({ words }) => inLanguagesLoaded(words).some((said) => wordsOf(said).includes(word)))?.key;

/** The blank as it is written in the language of who writes: its first word, in square brackets. */
export const blankIn = ({ words }: { words: string }): string => `[${wordsOf(t(words))[0] ?? ''}]`;

/** What a blank is given at once: what saras knows of it, else nothing. */
export const knownValue = (blank: string, known: Known): string => {
  const which = named(blank.slice(1, -1).trim().toLowerCase());
  return which ? known[which] : '';
};

/** The first word of a name as an email gives it: the first name, as far as saras can tell. */
export const firstNameOf = (name: string): string => name.trim().split(/[\s,]+/)[0] ?? '';

/** Who an email answered is from, and what it is about; nobody, for a new email. */
export interface Answered {
  fromName: string;
  fromAddr: string;
  subject: string;
}

/** What saras knows of a reply to an email, or of a new email, which answers nobody yet. */
export function knownFor(email?: Answered): Known {
  const { name, email: myEmail, organization } = me();
  return {
    firstName: firstNameOf(email?.fromName ?? ''),
    name: email?.fromName.trim() ?? '',
    email: email?.fromAddr ?? '',
    subject: email?.subject.replace(/^((re|fwd?|tr)\s*:\s*)+/i, '') ?? '',
    myFirstName: firstNameOf(name),
    myName: name,
    myEmail,
    organisation: organization.name,
    today: new Intl.DateTimeFormat(locale(), { dateStyle: 'long' }).format(new Date()),
  };
}
