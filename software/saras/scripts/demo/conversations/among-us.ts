// Mail the mailbox receives from its own address: what a device of the office, or a colleague who writes as the organisation,
// sends to it. It is received as any email is, and its card names who wrote it, not whom it went to: only a thread the mailbox
// began by an email it sent is "to" somebody.
import { US, lines, said } from '../conversation.ts';
import type { Conversation, Party } from '../conversation.ts';

/** Who writes from our own address, in each language of a demo. */
const SCANNER: Party = { name: 'Office scanner', address: US.address };
const SCANNEUR: Party = { name: 'Scanner du bureau', address: US.address };

/** One email, from our address to our address, with the document it carries: to sort, as anything that arrives. */
export const AMONG_US: Conversation[] = [
  { subject: 'Scanned document: contract signed by Niemi', emails: [
    said(SCANNER, 4, lines('A document of 3 pages was scanned on the second floor and sent to this address.', 'This message was sent by a device: do not answer it.'), { to: [US], pdf: 'scan-niemi-contract.pdf' }),
  ] },
];

export const ENTRE_NOUS: Conversation[] = [
  { subject: 'Document numérisé : contrat signé par le groupe Collin', french: true, emails: [
    said(SCANNEUR, 4, lines('Un document de 3 pages a été numérisé au deuxième étage et envoyé à cette adresse.', 'Ce message a été envoyé par un appareil : n’y répondez pas.'), { to: [US], pdf: 'scan-contrat-collin.pdf' }),
  ] },
];
