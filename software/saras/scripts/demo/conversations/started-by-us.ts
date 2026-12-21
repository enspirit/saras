// Conversations the mailbox started: saras keeps what we wrote first once they answered it. One
// email of ours that nobody answered is in no thread: saras holds the mail received, and what was
// sent around it (decision 0042).
import { US, lines, said } from '../conversation.ts';
import type { Conversation, Party } from '../conversation.ts';

const DANIEL: Party = { name: 'Daniel Kestrel', address: 'daniel@kestrelfoods.example' };
const INES: Party = { name: 'Inès Garnier', address: 'ines@garnier-logistique.example' };
const WALTER: Party = { name: 'Walter Niemi', address: 'walter@niemi-group.example' };

export const STARTED_BY_US: Conversation[] = [
  // Two emails: ours, then theirs. In our camp.
  { subject: 'Introduction: Brightwater and Kestrel Foods', standing: 'ours', emails: [
    said(US, 80, lines('Hello Daniel,', 'Maya Lindholm suggested I write to you. We run workshops for teams that take on new managers, and she thought the timing might suit Kestrel Foods.', 'Would a short conversation next week be of interest?', 'Kind regards,\nAlex Morgan\nBrightwater Consulting')),
    said(DANIEL, 30, lines('Hello Alex,', 'Thanks for reaching out, and yes, the timing is good: we promoted six team leads in September. Could you send a one-page outline and a price range before we talk?', 'Daniel'), { quotes: true }),
  ] },
  // Three emails: ours, theirs, ours. In their camp.
  { subject: 'Proposition d’atelier pour vos équipes', standing: 'waiting', french: true, emails: [
    said(US, 200, lines('Bonjour Madame Garnier,', 'Suite à notre échange au salon de Liège, voici comme convenu une proposition d’atelier d’une journée pour vos chefs d’équipe.', 'Je reste à votre disposition pour en parler.', 'Bien cordialement,\nAlex Morgan'), { pdf: 'proposition-atelier.pdf' }),
    said(INES, 150, lines('Bonjour,', 'Merci, la proposition nous intéresse. Deux questions : l’atelier peut-il se tenir dans nos locaux, et combien de participants au maximum ?', 'Inès Garnier')),
    said(US, 140, lines('Bonjour,', 'Oui, nous venons chez vous, et le groupe peut compter jusqu’à douze personnes. Quel mois vous conviendrait le mieux, février ou mars ?', 'Bien cordialement,\nAlex Morgan'), { quotes: true }),
  ] },
  // Three emails: ours twice, then theirs at last. Just arrived: to sort.
  { subject: 'Following up on our proposal', emails: [
    said(US, 260, lines('Hello Walter,', 'Please find attached the proposal we discussed: three days on site, in two visits.', 'Kind regards,\nAlex Morgan'), { pdf: 'proposal-niemi.pdf' }),
    said(US, 110, lines('Hello Walter,', 'A short note to ask whether you had time to read the proposal. I am happy to adapt it.', 'Alex')),
    said(WALTER, 5, lines('Alex,', 'Sorry for the silence, the quarter was heavy. The proposal is approved as it is. Send me the contract and we will sign this week.', 'Walter'), { quotes: true }),
  ] },
];
