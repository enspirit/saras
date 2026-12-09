// Conversations answered in turn, each side once: of four, seven and ten emails.
import { US, lines, said } from '../conversation.ts';
import type { Conversation, Party } from '../conversation.ts';

const AISHA: Party = { name: 'Aisha Karim', address: 'aisha@meridianhr.example' };
const THIBAULT: Party = { name: 'Thibault Roche', address: 'thibault@roche-distribution.example' };
const HELEN: Party = { name: 'Helen Strand', address: 'helen@strandbank.example' };

export const LONG: Conversation[] = [
  // Four emails, they started: in their camp.
  { subject: 'Quote for the onboarding programme', standing: 'sent', emails: [
    said(AISHA, 100, lines('Hello,', 'We hire a group of new advisers in February and would like you to run their onboarding programme, as last year. Could you send a quote?', 'Aisha Karim\nMeridian HR')),
    said(US, 96, lines('Hello Aisha,', 'With pleasure. Three sessions of half a day come to 4,800 euros before tax. How many people will the group count?', 'Kind regards,\nAlex Morgan')),
    said(AISHA, 72, lines('Eighteen people this time. Could the sessions take place at our office in Ghent rather than online?'), { quotes: true }),
    said(US, 70, lines('Yes, on site in Ghent suits us. For eighteen people we split the group in two for the second session, at the same price. The quote attached holds for thirty days.', 'Alex'), { quotes: true, pdf: 'quote-onboarding.pdf' }),
  ] },
  // Seven emails, they started and wrote last: in our camp.
  { subject: 'Erreur lors de l’import des contacts', standing: 'todo', french: true, emails: [
    said(THIBAULT, 75, lines('Bonjour,', 'L’import de notre fichier de contacts s’arrête à la ligne 212 avec le message « format non reconnu ». Le même fichier passait le mois dernier.', 'Thibault Roche')),
    said(US, 73, lines('Bonjour Monsieur Roche,', 'Pouvez-vous nous envoyer le fichier, ou au moins les lignes 210 à 215 ?', 'Bien cordialement,\nAlex Morgan')),
    said(THIBAULT, 51, 'Voici le fichier complet.', { pdf: 'contacts-novembre.pdf' }),
    said(US, 49, lines('Merci. La ligne 212 contient un numéro de téléphone avec une lettre (« 081 22 3O 14 », un O à la place d’un zéro). Corrigez-la et l’import devrait passer.'), { quotes: true }),
    said(THIBAULT, 28, 'C’est corrigé, l’import va plus loin mais s’arrête maintenant à la ligne 640, même message.'),
    said(US, 26, lines('Même cause à la ligne 640, et à trois autres plus bas : 702, 715 et 899. Nous pouvons aussi rendre l’import plus tolérant, il signalerait ces lignes sans s’arrêter. Le souhaitez-vous ?'), { quotes: true }),
    said(THIBAULT, 2, lines('Oui, volontiers, et en priorité si possible : nous importons un fichier chaque semaine.', 'Thibault Roche'), { quotes: true }),
  ] },
  // Ten emails, we started, they wrote last: signed, and solved.
  { subject: 'Contract renewal for 2027', standing: 'none', emails: [
    said(US, 310, lines('Hello Helen,', 'Our contract ends on 31 December. Shall we renew it on the same terms for 2027?', 'Kind regards,\nAlex Morgan\nBrightwater Consulting')),
    said(HELEN, 290, lines('Hello Alex,', 'In principle yes. Procurement asks for a new price list and for the notice period to go from three months to two.', 'Helen')),
    said(US, 262, lines('The price list is attached: day rates are unchanged, travel is now billed at cost. Two months of notice suits us.'), { pdf: 'price-list-2027.pdf' }),
    said(HELEN, 240, 'Thank you. Billing travel at cost will be questioned: can you cap it?'),
    said(US, 215, 'We can cap travel at 8% of the fees of each assignment. Would that pass?', { quotes: true }),
    said(HELEN, 190, 'It should. One more request from legal: they want our data processing annex, version 4, in place of yours.'),
    said(US, 166, lines('We read the annex. It suits us, except article 6: we cannot promise a deletion within 24 hours, our backups are kept for 30 days. We propose 30 days.')),
    said(HELEN, 120, 'Legal accepts 30 days. I am sending the contract for signature.', { quotes: true }),
    said(US, 95, 'Signed on our side, the copy is attached.', { pdf: 'contract-2027-signed.pdf' }),
    said(HELEN, 47, lines('Countersigned, you will receive the final copy from our platform. Thank you for the smooth renewal!', 'Helen'), { quotes: true }),
  ] },
];
