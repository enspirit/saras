// Conversations answered in no order: one side writes two or three emails before the other
// answers, and the last word is not always followed by a move.
import { US, lines, said } from '../conversation.ts';
import type { Conversation, Party } from '../conversation.ts';

const ROSA: Party = { name: 'Rosa Delgado', address: 'rosa@delgado-events.example' };
const ANTOINE: Party = { name: 'Antoine Mercier', address: 'antoine@mercier-groupe.example' };

export const UNEVEN: Conversation[] = [
  // Six emails: three of theirs, two of ours, one of theirs. In our camp.
  { subject: 'Photos and bios for the event page', standing: 'ours', emails: [
    said(ROSA, 58, lines('Hello,', 'For the event page I need a photo and a short bio of each of your two speakers, by Wednesday.', 'Rosa')),
    said(ROSA, 57.5, 'I forgot the template: the bios should follow the attached format, 80 words at most.', { pdf: 'bio-template.pdf' }),
    said(ROSA, 57, 'And one more thing: landscape photos please, at least 1600 pixels wide.'),
    said(US, 40, lines('Hello Rosa,', 'Here is the bio of Alex Morgan. The second speaker is Léa Martin; hers follows tomorrow with both photos.', 'Alex Morgan leads workshops on first-time management. Before Brightwater, Alex ran a support team of forty people.', 'Kind regards,\nAlex')),
    said(US, 39, 'A correction to my previous email: a support team of fourteen people, not forty.'),
    said(ROSA, 8, lines('Thanks, corrected. I am still missing the two photos and the bio of Léa: the page goes live on Thursday morning.', 'Rosa'), { quotes: true }),
  ] },
  // Eight emails: we started and wrote five of them; they wrote last, and it is still their turn.
  { subject: 'Budget 2027 : scénarios pour le comité', standing: 'waiting', french: true, emails: [
    said(US, 300, lines('Bonjour Monsieur Mercier,', 'Comme convenu, voici les trois scénarios de budget pour l’accompagnement 2027 : 20, 35 et 50 jours.', 'Bien cordialement,\nAlex Morgan'), { pdf: 'scenarios-2027.pdf' }),
    said(US, 280, 'Une précision : dans le scénario à 35 jours, les frais de déplacement sont inclus, contrairement aux deux autres.'),
    said(ANTOINE, 250, lines('Bonjour,', 'Merci. Pouvez-vous ajouter une variante du scénario à 35 jours sans les ateliers du second semestre ?', 'Antoine Mercier')),
    said(US, 245, 'Bien sûr, je vous l’envoie demain.', { quotes: true }),
    said(US, 230, 'Voici la variante : 27 jours, sans les ateliers du second semestre.', { pdf: 'scenario-27-jours.pdf' }),
    said(US, 200, 'Avez-vous pu regarder la variante ? Le comité approche et je peux encore l’ajuster.'),
    said(ANTOINE, 150, 'Bien reçu, c’est exactement ce qu’il me fallait.'),
    said(ANTOINE, 20, lines('Le comité se réunit le 18. Je reviens vers vous aussitôt après avec sa décision.', 'Antoine Mercier')),
  ] },
];
