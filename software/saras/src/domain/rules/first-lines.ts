// The sorting lines an organisation may be furnished with (shared/furnishing.ts, decision 0137), each a line any member could
// write: a reply brings a conversation back to our camp; so does a week of rest in their camp; what nobody wrote by hand is
// put where a conversation ends when it arrives, and says what it is where the organisation has the type of an email: a
// newsletter, a receipt (a machine sent it, and its subject says so), or a notification (anything else a machine sent).
import type { Attribute } from '../../../shared/attribute.ts';
import { DAYS_OF_REST } from '../../../shared/furnishing.ts';
import type { FurnishedRule } from '../../../shared/furnishing.ts';
import type { SortingLineGiven } from '../../../shared/rule.ts';

/** The places of what nobody wrote by hand among the values of the type of an email, as an organisation is furnished with it. */
const PERSON = '1';
const NEWSLETTER = '2';
const RECEIPT = '3';
const NOTIFICATION = '4';

/** Words of a subject that say a receipt, in the languages saras speaks: read without regard to case nor accents, where a word starts. */
export const RECEIPT_WORDS = ['receipt', 'invoice', 'payment', 'order', 'reçu', 'facture', 'paiement', 'commande'];

/** What a line of these gives: the step where a conversation ends, and the value of the type at this place, where the organisation has it still. */
const putAside = (type: Attribute | undefined, place: string): SortingLineGiven['gives'] => ({ status: 'closed', ...(type?.values.some(({ key }) => key === place) ? { [type.key]: place } : {}) });

/** What nobody wrote by hand, put aside: newsletters, receipts by any word that says one, and the rest of what a machine sent. */
const aside = (type: Attribute | undefined): SortingLineGiven[] => [
  { newsletter: true, gives: putAside(type, NEWSLETTER) },
  { machine: true, subject: RECEIPT_WORDS.join(' | '), gives: putAside(type, RECEIPT) },
  { machine: true, gives: putAside(type, NOTIFICATION) },
];

/** What a person wrote says so, where the organisation has the type with that value still, and stays to sort (decision 0136). */
const byAPerson = (type: Attribute | undefined): SortingLineGiven[] => (type?.values.some(({ key }) => key === PERSON) ? [{ person: true, gives: { [type.key]: PERSON } }] : []);

/** The lines of the rules asked for, for every mailbox; `type` is the attribute that says what an email is, when the organisation has it: then what a person wrote says so, whatever the rules. */
export const firstLines = (rules: FurnishedRule[], type?: Attribute): SortingLineGiven[] => [
  ...byAPerson(type),
  ...(rules.includes('back') ? [{ on: 'write' as const, standingIn: ['waiting' as const, 'closed' as const], gives: { status: 'ours' as const } }] : []),
  ...(rules.includes('rest') ? [{ on: 'stay' as const, standingIn: ['waiting' as const], afterDays: DAYS_OF_REST, gives: { status: 'ours' as const } }] : []),
  ...(rules.includes('aside') ? aside(type) : []),
];
