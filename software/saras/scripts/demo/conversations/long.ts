// Conversations answered in turn, each side once: of four, seven and ten emails. The one of seven
// ends with a long email of theirs, the one of ten holds a long one of ours in its middle.
import { US, lines, said } from '../conversation.ts';
import type { Conversation, Party } from '../conversation.ts';

const AISHA: Party = { name: 'Aisha Karim', address: 'aisha@meridianhr.example' };
const THIBAULT: Party = { name: 'Thibault Roche', address: 'thibault@roche-distribution.example' };
const HELEN: Party = { name: 'Helen Strand', address: 'helen@strandbank.example' };

const WEEKLY_IMPORT = lines(
  'Bonjour,',
  'Oui, volontiers, et en priorité si possible. Pour que vous compreniez pourquoi, voici comment nous travaillons.',
  'Chaque lundi matin, nos six commerciaux exportent de leur téléphone les contacts pris sur le terrain la semaine précédente. Chacun m’envoie son fichier, je les assemble dans un seul tableau et je l’importe chez vous avant 10 heures, parce que la réunion commerciale de 11 heures part de cette liste. Un import qui s’arrête, c’est une réunion qui se tient sur les chiffres de la semaine d’avant.',
  'Les numéros de téléphone sont saisis à la main, souvent dans une voiture, et les erreurs sont inévitables : un O pour un zéro, un espace en trop, un indicatif oublié, parfois une adresse e-mail dans la colonne du téléphone. Sur les 900 lignes d’un fichier moyen, j’en trouve entre cinq et quinze. Les chercher une par une me prend une bonne heure, et je ne les vois pas toutes.',
  'Ce qui nous aiderait vraiment : que l’import aille jusqu’au bout, qu’il laisse de côté les lignes qu’il ne comprend pas, et qu’il me donne à la fin la liste de ces lignes avec la raison, pour que je les renvoie au commercial concerné. Si en plus il pouvait corriger lui-même les cas évidents, comme le O à la place du zéro ou les espaces, ce serait parfait, mais ce n’est pas indispensable.',
  'Deux questions encore. Pouvez-vous me dire à partir de quand ce serait en place, même approximativement ? Et d’ici là, existe-t-il un moyen de vérifier un fichier avant de l’importer, pour que je connaisse les lignes fautives sans lancer l’import cinq fois ?',
  'Merci pour votre réactivité depuis le début de cet échange, c’est apprécié ici.',
  'Thibault Roche\nResponsable administration des ventes\nRoche Distribution',
);

const ANNEX = lines(
  'Hello Helen,',
  'We read the data processing annex, version 4, with our counsel. It suits us in the main, and I would rather go through it article by article than leave anything implicit.',
  'Articles 1 to 3 (purpose, categories of data, duration): no remark. The data we hold about your staff is what you list: names, work addresses, roles, and what participants write during workshops. We keep nothing else.',
  'Article 4 (sub-processors): we use two, a hosting provider in Frankfurt and a video platform for remote sessions. Both are on the list you approved last year. We agree to tell you thirty days before adding another, as the article asks.',
  'Article 5 (security measures): agreed as written. Our last external review was done in March; I can send you the summary.',
  'Article 6 (deletion): this is the one point we cannot sign as it stands. It asks for deletion within 24 hours of a request. We can delete from our working systems within two working days, but our backups are kept for 30 days and cannot be edited one record at a time: what is deleted disappears from them as they expire. We therefore propose: deletion from working systems within two working days, and from backups within 30 days, with a written confirmation at each stage.',
  'Article 7 (incidents): you ask to be told within 24 hours. We agree, and we already commit to this in our own policy.',
  'Article 8 (audits): one audit a year with two weeks of notice suits us. We ask only that the auditor signs our confidentiality terms, since other clients’ material is visible in the same premises.',
  'Articles 9 and 10 (liability, governing law): unchanged from version 3, which we signed.',
  'If legal accepts the wording on article 6, we can sign the annex with the contract. I attach the article rewritten as proposed, with the changes marked.',
  'Kind regards,\nAlex Morgan\nBrightwater Consulting',
);

export const LONG: Conversation[] = [
  // Four emails, they started: in their camp.
  { subject: 'Quote for the onboarding programme', standing: 'waiting', emails: [
    said(AISHA, 100, lines('Hello,', 'We hire a group of new advisers in February and would like you to run their onboarding programme, as last year. Could you send a quote?', 'Aisha Karim\nMeridian HR')),
    said(US, 96, lines('Hello Aisha,', 'With pleasure. Three sessions of half a day come to 4,800 euros before tax. How many people will the group count?', 'Kind regards,\nAlex Morgan')),
    said(AISHA, 72, lines('Eighteen people this time. Could the sessions take place at our office in Ghent rather than online?'), { quotes: true }),
    said(US, 70, lines('Yes, on site in Ghent suits us. For eighteen people we split the group in two for the second session, at the same price. The quote attached holds for thirty days.', 'Alex'), { quotes: true, pdf: 'quote-onboarding.pdf' }),
  ] },
  // Seven emails, they started and wrote last: in our camp.
  { subject: 'Erreur lors de l’import des contacts', standing: 'ours', french: true, emails: [
    said(THIBAULT, 75, lines('Bonjour,', 'L’import de notre fichier de contacts s’arrête à la ligne 212 avec le message « format non reconnu ». Le même fichier passait le mois dernier.', 'Thibault Roche')),
    said(US, 73, lines('Bonjour Monsieur Roche,', 'Pouvez-vous nous envoyer le fichier, ou au moins les lignes 210 à 215 ?', 'Bien cordialement,\nAlex Morgan')),
    said(THIBAULT, 51, 'Voici le fichier complet.', { pdf: 'contacts-novembre.pdf' }),
    said(US, 49, lines('Merci. La ligne 212 contient un numéro de téléphone avec une lettre (« 081 22 3O 14 », un O à la place d’un zéro). Corrigez-la et l’import devrait passer.'), { quotes: true }),
    said(THIBAULT, 28, 'C’est corrigé, l’import va plus loin mais s’arrête maintenant à la ligne 640, même message.'),
    said(US, 26, lines('Même cause à la ligne 640, et à trois autres plus bas : 702, 715 et 899. Nous pouvons aussi rendre l’import plus tolérant, il signalerait ces lignes sans s’arrêter. Le souhaitez-vous ?'), { quotes: true }),
    said(THIBAULT, 2, WEEKLY_IMPORT, { quotes: true }),
  ] },
  // Ten emails, we started, they wrote last: signed, and solved.
  { subject: 'Contract renewal for 2027', standing: 'closed', emails: [
    said(US, 310, lines('Hello Helen,', 'Our contract ends on 31 December. Shall we renew it on the same terms for 2027?', 'Kind regards,\nAlex Morgan\nBrightwater Consulting')),
    said(HELEN, 290, lines('Hello Alex,', 'In principle yes. Procurement asks for a new price list and for the notice period to go from three months to two.', 'Helen')),
    said(US, 262, lines('The price list is attached: day rates are unchanged, travel is now billed at cost. Two months of notice suits us.'), { pdf: 'price-list-2027.pdf' }),
    said(HELEN, 240, 'Thank you. Billing travel at cost will be questioned: can you cap it?'),
    said(US, 215, 'We can cap travel at 8% of the fees of each assignment. Would that pass?', { quotes: true }),
    said(HELEN, 190, 'It should. One more request from legal: they want our data processing annex, version 4, in place of yours.'),
    said(US, 166, ANNEX, { pdf: 'annex-article-6.pdf' }),
    said(HELEN, 120, 'Legal accepts 30 days. I am sending the contract for signature.', { quotes: true }),
    said(US, 95, 'Signed on our side, the copy is attached.', { pdf: 'contract-2027-signed.pdf' }),
    said(HELEN, 47, lines('Countersigned, you will receive the final copy from our platform. Thank you for the smooth renewal!', 'Helen'), { quotes: true }),
  ] },
];
