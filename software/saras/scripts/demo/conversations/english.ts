// The conversations of the demo in English: the mail of a small consultancy, told to show that where a
// thread stands and who wrote last in it are two things. Each step holds threads with either side
// writing last, and three are there to be moved while somebody watches: answered with a question and
// still in our camp, answered by them and still in theirs, and what arrived this morning, to sort.
// ./french.ts tells the same conversations in French, one for one and in the same order.
import { GENERATED, NEWSLETTER, US, lines, said } from '../conversation.ts';
import type { Conversation, Party } from '../conversation.ts';

const TOM: Party = { name: 'Tom Avery', address: 'tom@averybuild.example' };
const ACCOUNTS: Party = { name: 'Northwind Accounts', address: 'accounts@northwind.example' };
const BRIEF: Party = { name: 'The Weekly Brief', address: 'newsletter@news.example' };
const RAIL: Party = { name: 'Railway Tickets', address: 'no-reply@rail.example' };
const HOSTING: Party = { name: 'Cloud Hosting', address: 'billing@hosting.example' };
const PETER: Party = { name: 'Peter Lang', address: 'peter@langhaus.example' };
const WALTER: Party = { name: 'Walter Niemi', address: 'walter@niemi-group.example' };
const CLAIRE: Party = { name: 'Claire Fontaine', address: 'claire@fontaine-partners.example' };
const NORA: Party = { name: 'Nora Hale', address: 'nora@greyfield.example' };
const MAYA: Party = { name: 'Maya Lindholm', address: 'maya@fjordworks.example' };
const HANNAH: Party = { name: 'Hannah Becker', address: 'hannah@becker-partner.example' };
const BEN: Party = { name: 'Ben Achterberg', address: 'ben@polderlab.example' };
const DANIEL: Party = { name: 'Daniel Kestrel', address: 'daniel@kestrelfoods.example' };
const OLIVER: Party = { name: 'Oliver Reynard', address: 'oliver@reynard-law.example' };
const LUCY: Party = { name: 'Lucy Merchant', address: 'lucy@merchant-sons.example' };
const GRACE: Party = { name: 'Grace Oduya', address: 'grace@harbourline.example' };
const VICTOR: Party = { name: 'Victor Stane', address: 'victor@growthpilot.example' };
const KELLY: Party = { name: 'Kelly Brandt', address: 'kelly@leadforge.example' };

const ALEX = 'Kind regards,\nAlex Morgan\nBrightwater Consulting';

/** Just arrived, or never sorted: nobody said whose turn it is. */
const TO_SORT: Conversation[] = [
  { subject: 'Ten things to read this week', emails: [
    said(BRIEF, 2, lines('This week: remote teams, landing pages that work, and a long read on procurement.', 'Unsubscribe at any time.'), { headers: NEWSLETTER }),
  ] },
  { subject: 'Your ticket Brussels – Paris, 14 January', emails: [
    said(RAIL, 8, lines('Your booking is confirmed. Your ticket is attached to your account.', 'This is an automatic message, please do not reply.')),
  ] },
  { subject: 'Receipt for your payment of December', emails: [
    said(HOSTING, 20, lines('We received your payment of 48.00 EUR for the month of December.', 'Thank you.'), { headers: GENERATED }),
  ] },
  { subject: 'Quote for a two-day training in January', emails: [
    said(TOM, 3, lines('Hello,', 'We would like to organise a two-day training for eight site managers in January, at our offices in Leeds. Could you send us a quote, and tell us which dates would suit you?', 'Kind regards,\nTom Avery\nAvery Build')),
  ] },
  { subject: 'Invoice 2026-118: a question on line 3', emails: [
    said(ACCOUNTS, 6, lines('Good morning,', 'We received invoice 2026-118. Line 3 bills two days of preparation where the order mentions one and a half. Could you confirm which is right, or send a corrected invoice?', 'Thank you,\nNorthwind Accounts'), { pdf: 'invoice-2026-118.pdf' }),
  ] },
  // We started it and wrote twice; they answered at last, this morning.
  { subject: 'Following up on our proposal', emails: [
    said(US, 260, lines('Hello Walter,', 'Please find attached the proposal we discussed: three days on site, in two visits.', ALEX), { pdf: 'proposal-niemi.pdf' }),
    said(US, 110, lines('Hello Walter,', 'A short note to ask whether you had time to read the proposal. I am happy to adapt it.', 'Alex')),
    said(WALTER, 5, lines('Alex,', 'Sorry for the silence, the quarter was heavy. The proposal is approved as it is. Send me the contract and we will sign this week.', 'Walter'), { quotes: true }),
  ] },
  // Answered from a phone, in the mail client: we wrote last, and nobody sorted it in saras.
  { subject: 'Wi-Fi code for the training room', emails: [
    said(PETER, 27, lines('Hi,', 'We are in the training room and nobody has the Wi-Fi code. Do you still have it from last time?', 'Peter')),
    said(US, 26.5, lines('It is on the whiteboard at reception: guest-langhaus / Autumn2026.', 'Sent from my phone')),
  ] },
];

/** In our camp: the next move is ours, whoever wrote last. */
const OURS: Conversation[] = [
  // Not answered yet. A reply was begun and waits as a draft.
  { subject: 'Signed quote needed before Friday', standing: 'ours', topic: 2, priority: 1, emails: [
    said(CLAIRE, 20, lines('Hello,', 'Thank you for the workshop proposal. Our board meets on Friday morning and I would like to bring them the signed quote. Could you send the final version, with the two extra sessions we discussed, by Thursday evening?', 'Kind regards,\nClaire Fontaine')),
  ] },
  // We answered, and it stays in our camp: what we wrote is a promise, and the work is still ours to do.
  { subject: 'Access for two new colleagues', standing: 'ours', topic: 3, emails: [
    said(NORA, 30, lines('Hello,', 'Two colleagues join us on Monday: Farah Idrissi and Tom Weller. Could you create their accounts on the learning platform before then, with the same rights as mine?', 'Thanks,\nNora')),
    said(US, 28, lines('Hello Nora,', 'Noted. We will create both accounts tomorrow and confirm here once they can sign in.', ALEX), { quotes: true }),
  ] },
  // We answered with a question a moment ago: it is their turn, and nobody said so yet. The one to move to their camp while somebody watches.
  { subject: 'Dates for the January workshop', standing: 'ours', topic: 4, emails: [
    said(MAYA, 26, lines('Hello,', 'For the January workshop, the 14th and the 21st both work for us. The 21st would be better for the team in Oslo. Which do you prefer?', 'Maya')),
    said(US, 1.5, lines('Hello Maya,', 'The 21st suits us too, let us keep it.', 'One thing we need from you before we book the trainer: how many people will attend, and would you rather have one group for the whole day or two half-day groups?', ALEX), { quotes: true }),
  ] },
  // We asked, they answered: they wrote last, and it came back to our camp.
  { subject: 'Purchase order for the March audit', standing: 'ours', topic: 1, priority: 1, emails: [
    said(HANNAH, 75, lines('Hello,', 'The March audit is approved on our side. Please send your invoice for the first instalment so that we can pay it before the end of the month.', 'Best regards,\nHannah Becker')),
    said(US, 70, lines('Hello Hannah,', 'Thank you, that is good news. Two things we need to issue the invoice: which of your two companies should it be addressed to, and is there a purchase order number to quote?', ALEX), { quotes: true }),
    said(HANNAH, 9, lines('Hello Alex,', 'Please address it to Becker & Partner Holding, not to the consulting company. The purchase order is PO-4471, attached. Our accounts department closes on the 28th, so we would need the invoice by Wednesday.', 'Hannah'), { quotes: true, pdf: 'PO-4471.pdf' }),
  ] },
];

/** In their camp: we wait for them, whoever wrote last. */
const THEIRS: Conversation[] = [
  // We answered with a question, and said it was their turn.
  { subject: 'Slides from last week’s session', standing: 'waiting', topic: 3, emails: [
    said(BEN, 70, lines('Hi,', 'Could you share the slides from last week’s session? Two people missed the afternoon.', 'Ben')),
    said(US, 66, lines('Hi Ben,', 'Here they are: https://files.brightwater.example/sessions/polderlab-2.pdf', 'One question for the next group: which of the two exercises would you like us to rework, the interview or the role play?', 'Alex'), { quotes: true }),
  ] },
  // They wrote last, and it is still their turn: what they wrote is that they will come back to us.
  { subject: 'A workshop for your new team leads', standing: 'waiting', topic: 2, emails: [
    said(US, 200, lines('Hello Daniel,', 'Maya Lindholm suggested I write to you. We run workshops for teams that take on new managers, and she thought the timing might suit Kestrel Foods.', 'Would a short conversation next week be of interest?', ALEX)),
    said(DANIEL, 150, lines('Hello Alex,', 'Thanks for reaching out, and yes, the timing is good: we promoted six team leads in September. Could you send a one-page outline and a price range before we talk?', 'Daniel'), { quotes: true }),
    said(US, 140, lines('Hello Daniel,', 'Here is the outline, with the price for a group of six to ten people. Would you rather hold it on one full day, or on two mornings a week apart?', ALEX), { quotes: true, pdf: 'workshop-outline.pdf' }),
    said(DANIEL, 90, lines('Hello Alex,', 'Thank you, this looks right. I cannot choose the format on my own: I am presenting it to our HR director on the 18th and will come back to you right after with her answer.', 'Daniel'), { quotes: true }),
  ] },
  // They answered our question this morning and it still stands in their camp: it waits in the wrong one. The one to bring back to ours while somebody watches.
  { subject: 'Service contract: two remarks', standing: 'waiting', topic: 2, priority: 1, emails: [
    said(OLIVER, 120, lines('Hello,', 'Please find attached the annotated contract. Two points: the confidentiality clause (article 7) seems too broad to us, and the payment term should be 30 days end of month. What do you think?', 'Best regards,\nOliver Reynard'), { pdf: 'contract-annotated.pdf' }),
    said(US, 100, lines('Hello Oliver,', 'Thirty days end of month is fine with us. For article 7, we can limit confidentiality to three years after the end of the contract instead of leaving it unlimited. Would that suit your client?', ALEX), { quotes: true }),
    said(OLIVER, 4, lines('Hello Alex,', 'Three years suits us. Please send the amended version and we will have it signed this week.', 'Oliver Reynard'), { quotes: true }),
  ] },
];

/** Solved, and archived: nothing is expected of anybody. */
const CLOSED: Conversation[] = [
  // Answered, and solved by us at once.
  { subject: 'Billing address to correct', standing: 'closed', topic: 1, emails: [
    said(LUCY, 96, lines('Hello,', 'Our head office has moved: please address your next invoices to 14 Tanners Row, Leeds LS1 4AP. The VAT number does not change.', 'Kind regards,\nLucy Merchant')),
    said(US, 94, lines('Hello Lucy,', 'It is corrected: the next invoice will go to the new address.', ALEX), { quotes: true }),
  ] },
  // They wrote last, to say thanks: solved all the same.
  { subject: 'Parking on the day of the audit', standing: 'closed', topic: 4, emails: [
    said(GRACE, 120, lines('Hello,', 'Will your team come by car on the 12th? I can book two spaces in the visitors’ car park if you give me the plates.', 'Grace')),
    said(US, 118, lines('Hello Grace,', 'Yes, one car: 1-KXB-482. One space is enough.', 'Thank you,\nAlex')),
    said(GRACE, 117, 'Perfect, booked. See you on the 12th!', { quotes: true }),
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

export const ENGLISH: Conversation[] = [...TO_SORT, ...OURS, ...THEIRS, ...CLOSED];
