// Conversations of two or three emails that they started. Each stands in another step, and not by
// who wrote last: acknowledged and still ours, answered and theirs, answered and solved, thanked
// and solved, declined and archived, answered from a phone and never sorted.
import { US, lines, said } from '../conversation.ts';
import type { Conversation, Party } from '../conversation.ts';

const NORA: Party = { name: 'Nora Hale', address: 'nora@greyfield.example' };
const BEN: Party = { name: 'Ben Achterberg', address: 'ben@polderlab.example' };
const LUCIE: Party = { name: 'Lucie Marchand', address: 'lucie@marchand-fils.example' };
const GRACE: Party = { name: 'Grace Oduya', address: 'grace@harbourline.example' };
const PETER: Party = { name: 'Peter Lang', address: 'peter@langhaus.example' };
const VICTOR: Party = { name: 'Victor Stane', address: 'victor@growthpilot.example' };
const KELLY: Party = { name: 'Kelly Brandt', address: 'kelly@leadforge.example' };

export const SHORT: Conversation[] = [
  // Acknowledged, and still in our camp: the work is ours to do.
  { subject: 'Access for two new colleagues', standing: 'ours', emails: [
    said(NORA, 52, lines('Hello,', 'Two colleagues join us on Monday: Farah Idrissi and Tom Weller. Could you create their accounts before then, with the same rights as mine?', 'Thanks,\nNora')),
    said(US, 50, lines('Hello Nora,', 'Noted. We will create both accounts tomorrow and confirm here once they can sign in.', 'Kind regards,\nAlex Morgan\nBrightwater Consulting')),
  ] },
  // Answered with a question: in their camp.
  { subject: 'Slides from last week’s session', standing: 'waiting', emails: [
    said(BEN, 70, lines('Hi,', 'Could you share the slides from last week’s session? Two people missed the afternoon.', 'Ben')),
    said(US, 66, lines('Hi Ben,', 'Here they are: https://files.brightwater.example/sessions/polderlab-2.pdf', 'One question for the next group: which of the two exercises would you like us to rework, the interview or the role play?', 'Alex'), { quotes: true }),
  ] },
  // Answered, and solved by us at once: nothing is expected.
  { subject: 'Adresse de facturation à corriger', standing: 'closed', french: true, emails: [
    said(LUCIE, 96, lines('Bonjour,', 'Notre siège a déménagé : merci d’adresser vos prochaines factures au 14 rue des Tanneurs, 5000 Namur. Le numéro de TVA ne change pas.', 'Bien à vous,\nLucie Marchand')),
    said(US, 94, lines('Bonjour Madame Marchand,', 'C’est corrigé : la prochaine facture partira à la nouvelle adresse.', 'Bien cordialement,\nAlex Morgan\nBrightwater Consulting')),
  ] },
  // They wrote last, to say thanks: solved all the same.
  { subject: 'Parking on the day of the audit', standing: 'closed', emails: [
    said(GRACE, 120, lines('Hello,', 'Will your team come by car on the 12th? I can book two spaces in the visitors’ car park if you give me the plates.', 'Grace')),
    said(US, 118, lines('Hello Grace,', 'Yes, one car: 1-KXB-482. One space is enough.', 'Thank you,\nAlex')),
    said(GRACE, 117, 'Perfect, booked. See you on the 12th!', { quotes: true }),
  ] },
  // Answered from a phone, in the mail client: nobody sorted it in saras.
  { subject: 'Wi-Fi code for the training room', emails: [
    said(PETER, 27, lines('Hi,', 'We are in the training room and nobody has the Wi-Fi code. Do you still have it from last time?', 'Peter')),
    said(US, 26.5, lines('It is on the whiteboard at reception: guest-langhaus / Autumn2026.', 'Sent from my phone')),
  ] },
  // Declined politely, then archived.
  { subject: 'Partnership opportunity for your agency', standing: 'dropped', emails: [
    said(VICTOR, 180, lines('Hi there,', 'I help consultancies like yours double their inbound leads in 90 days. Do you have 15 minutes this week for a quick chat?', 'Victor Stane\nGrowthPilot')),
    said(US, 170, lines('Hello Victor,', 'Thank you, but this is not something we are looking for at the moment.', 'Kind regards,\nAlex Morgan')),
  ] },
  // Two emails, both theirs, never answered: archived.
  { subject: 'A short demo of our lead tool?', standing: 'dropped', emails: [
    said(KELLY, 130, lines('Hello,', 'LeadForge finds the buyers who are looking for consultants right now. May I show you in a 20-minute demo?', 'Kelly Brandt')),
    said(KELLY, 60, 'Just bumping this to the top of your inbox. Would Thursday work?', { quotes: true }),
  ] },
];
