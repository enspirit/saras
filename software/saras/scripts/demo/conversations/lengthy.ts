// Conversations with a long email: alone in its thread, last of a short one, and in the middle of
// a short one. Two of the long threads hold one too (./long.ts): inside the one of ten, and last
// of the one of seven.
import { US, lines, said } from '../conversation.ts';
import type { Conversation, Party } from '../conversation.ts';

const INGRID: Party = { name: 'Ingrid Solberg', address: 'ingrid@nordhavn-energy.example' };
const MATHILDE: Party = { name: 'Mathilde Renaud', address: 'mathilde@renaud-sante.example' };
const OMAR: Party = { name: 'Omar Haddad', address: 'omar@haddad-partners.example' };

const REQUEST = lines(
  'Dear Brightwater team,',
  'Nordhavn Energy is looking for a partner to design and run a leadership programme for its first-line managers in 2027. You were recommended to us by two companies of our network, and I would like to invite you to submit a proposal. I describe below what we have in mind, so that you can tell us early whether this is something you would take on.',
  '1. Who it is for. We have 64 first-line managers across four sites: Bergen, Stavanger, Aberdeen and Esbjerg. About a third were promoted in the last eighteen months, most of them from technical roles, and have had no management training at all. The others have between three and fifteen years of experience and have followed, at best, a two-day course long ago. The working language is English, but several groups would be more at ease in Norwegian or Danish for the practical exercises.',
  '2. What we expect. We are not looking for a catalogue course. The programme should start from the situations our managers actually meet: shift handovers, safety conversations that nobody wants to have, appraisals of former colleagues, and a planning that changes every week with the weather. We would like a mix of short sessions on site, practice between sessions with a peer, and some individual coaching for those who ask for it. We would also like their own managers to be involved, at least at the start and at the end.',
  '3. Practical constraints. No session can last more than half a day, because of the shift patterns, and nothing can be planned in the last two weeks of a quarter. The offshore rotation means that a given group is only complete every third week. Travel between sites should stay limited: we would rather have you come to each site than gather everyone in one place.',
  '4. What we would like to receive. A description of your approach in a few pages, an outline of the programme over the year, the people who would run it and their experience in industrial settings, two references we may contact, and what it would cost, split by site, with your assumptions on group sizes. A fixed price for the design phase and a price per session afterwards would suit us best.',
  '5. Timing. We would like to receive proposals by the end of next month, meet two or three candidates in the following weeks, and decide before the summer, for a start in September with a pilot group in Bergen.',
  'I am of course available to answer questions before you write anything, and happy to organise a conversation with two of our site managers if that helps you understand the context.',
  'With kind regards,\nIngrid Solberg\nHead of People Development\nNordhavn Energy',
);

const FEEDBACK = lines(
  'Bonjour,',
  'Merci pour votre message. J’ai pris le temps de recueillir les avis des douze participants avant de vous répondre, et je préfère vous donner un retour complet plutôt que deux lignes.',
  'Ce qui a très bien fonctionné. La première matinée, consacrée aux situations vécues, a fait l’unanimité : plusieurs participants m’ont dit que c’était la première fois qu’une formation partait de leur quotidien et non d’un modèle. Les jeux de rôle sur l’entretien de recadrage ont été cités par neuf personnes sur douze comme le moment le plus utile des deux jours. Le support remis à la fin, court et concret, circule déjà dans deux autres services.',
  'Ce qui a moins bien fonctionné. L’après-midi du premier jour a été jugée trop dense : trois outils présentés en deux heures, sans temps pour les essayer. La partie sur la délégation est arrivée trop tard dans la seconde journée, quand l’attention baissait, alors que c’est le sujet sur lequel nos responsables d’unité ont le plus de difficultés. Deux participantes ont regretté que les exemples viennent presque tous de l’industrie : dans un établissement de soins, les contraintes d’horaires et la relation aux familles changent beaucoup de choses.',
  'Sur l’organisation. La salle était trop petite pour travailler en sous-groupes, c’est de notre fait et nous en réserverons une autre. En revanche, les horaires de 9h à 17h ne conviennent pas aux équipes de nuit, qui sont venues après leur service : pour elles, deux demi-journées auraient été préférables.',
  'Ce que nous souhaiterions pour la suite. D’abord, une demi-journée de suivi dans trois mois, pour revenir sur ce que chacun a réellement mis en pratique. Ensuite, une version adaptée pour les responsables de nuit, en deux demi-journées. Enfin, si c’est possible, quelques exemples tirés du secteur des soins : je peux vous mettre en contact avec deux cadres qui accepteraient de vous raconter leurs situations.',
  'Dans l’ensemble, la note moyenne donnée par les participants est de 8,4 sur 10, et dix d’entre eux recommanderaient la formation à un collègue. Nous souhaitons donc continuer avec vous, en tenant compte de ce qui précède. Pouvez-vous me dire ce qui vous paraît réalisable, et dans quels délais ?',
  'Bien cordialement,\nMathilde Renaud\nDirectrice des ressources humaines',
);

const CERTIFICATION = lines(
  'Hello Omar,',
  'Gladly. The certification has four steps, and most people complete them in five to seven months.',
  'First, the two foundation modules, two days each, which you have already followed: nothing more to do there, your attendance was recorded and stays valid for three years.',
  'Second, the practice period. You run at least three workshops of your own, of half a day or more, with real groups in your organisation. For each you send us the outline beforehand and a short account afterwards: what you planned, what happened, what you would change. One of us reads them and answers within a week. There is no grade at this stage; the point is that you try the methods on your own ground and that we can see how you reason about them.',
  'Third, the observed session. One of us attends a workshop you run, on site or by video, and spends an hour with you afterwards. We look at four things: how you frame the session, how you handle a group that resists, how you use what participants bring rather than your slides, and how you close. You receive a written report within ten days. If one of the four is not yet there, you run a second observed session a few weeks later, at no extra cost.',
  'Fourth, the final conversation, an hour with two of us, on a case you choose from your practice. It is a professional discussion, not an exam: nobody has failed it so far who had passed the observed session.',
  'On cost: the practice period and the final conversation are included in what you paid for the foundation modules. The observed session is billed as one day, plus travel when it is on site. On time: count about six working days in all, spread over the period, beyond the workshops you would run anyway.',
  'Once certified, you may use our material under your own name, you are listed on our site if you wish, and you are invited to the two practice days we hold each year for certified facilitators.',
  'Tell me when you would like to start the practice period and I will send you the outline template.',
  'Kind regards,\nAlex Morgan\nBrightwater Consulting',
);

export const LENGTHY: Conversation[] = [
  // One email, theirs and long. Just arrived: to sort.
  { subject: 'Request for proposal: leadership programme 2027', emails: [said(INGRID, 16, REQUEST)] },
  // Two emails: a short one of ours, then a long one of theirs. In our camp.
  { subject: 'Votre retour sur la formation de novembre', standing: 'ours', french: true, emails: [
    said(US, 64, lines('Bonjour Madame Renaud,', 'Deux semaines ont passé depuis la formation : qu’en ont pensé vos équipes ? Quelques mots nous suffisent.', 'Bien cordialement,\nAlex Morgan')),
    said(MATHILDE, 21, FEEDBACK, { quotes: true }),
  ] },
  // Three emails, the long one of ours in the middle. Thanked, and solved.
  { subject: 'How the certification works', standing: 'closed', emails: [
    said(OMAR, 125, lines('Hello,', 'I followed your two foundation modules last spring. What does it take to be certified, and how long does it usually last?', 'Omar')),
    said(US, 122, CERTIFICATION),
    said(OMAR, 121, 'Crystal clear, thank you. I will come back to you in January to start.'),
  ] },
];
