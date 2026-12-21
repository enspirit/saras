// Conversations between more than two parties: with us writing among them, with a colleague who
// writes from her own address, and without us writing at all, the mailbox being only in copy.
import { US, lines, said } from '../conversation.ts';
import type { Conversation, Party } from '../conversation.ts';

const MARTA: Party = { name: 'Marta Pinto', address: 'marta@atlantica.example' };
const RUI: Party = { name: 'Rui Carvalho', address: 'rui@atlantica.example' };
const DANA: Party = { name: 'Dana Whitlock', address: 'dana@whitlock-legal.example' };
/** A colleague, who writes from her own mailbox, which saras does not know: her emails are received as any other. */
const LEA: Party = { name: 'Léa Martin', address: 'lea@corp.example' };
const KAREN: Party = { name: 'Karen Voss', address: 'karen@voss-facilities.example' };
const JOEL: Party = { name: 'Joël Lambert', address: 'joel@halle-nord.example' };
const TESSA: Party = { name: 'Tessa Nyberg', address: 'tessa@nyberg-catering.example' };
const CAMILLE: Party = { name: 'Camille Petit', address: 'camille@petit-associes.example' };
const HUGO: Party = { name: 'Hugo Blanc', address: 'hugo@petit-associes.example' };

const AGENDA = '<p>Hello all,</p><p>Here is what we would like to cover on the day:</p><ol><li><strong>09:30</strong> Welcome, and who does what</li><li><strong>10:00</strong> The scope, <em>as signed</em></li><li><strong>11:30</strong> Planning of the first three months</li><li><strong>14:00</strong> Risks and open questions</li></ol><p>The room is booked until 16:00: <a href="https://atlantica.example/rooms/tejo">Sala Tejo</a>.</p><p>Rui</p>';

export const CROWDS: Conversation[] = [
  // Six emails between five people, us among them. We wrote last and still owe the agenda: in our camp.
  { subject: 'Kick-off agenda for the Lisbon project', standing: 'ours', emails: [
    said(MARTA, 90, lines('Hello,', 'Could you propose an agenda for the kick-off on the 20th? Rui, in copy, runs the project on our side.', 'Marta'), { cc: [RUI] }),
    said(US, 86, lines('Hello Marta, hello Rui,', 'Gladly. I add Léa Martin, who will lead the project with me. A first agenda follows by Friday.', 'Alex Morgan'), { to: [MARTA], cc: [RUI, LEA] }),
    said(LEA, 84, lines('Hello both,', 'Pleased to meet you. To prepare: how many people will attend, and do they all know the scope that was signed?', 'Léa'), { to: [MARTA, RUI], cc: [US] }),
    said(RUI, 60, lines('Hello all,', 'Here is what we would like to cover on the day: welcome and who does what, the scope as signed, the planning of the first three months, risks and open questions. The room is booked until 16:00.', 'Rui'), { to: [US, LEA], cc: [MARTA], html: AGENDA }),
    said(DANA, 44, lines('Good afternoon,', 'Marta asked me to join for the part on the scope. Please allow thirty minutes for the confidentiality terms, and send me the list of attendees.', 'Dana Whitlock\nWhitlock Legal'), { to: [US], cc: [MARTA, RUI, LEA] }),
    said(US, 41, lines('Hello all,', 'Thank you Rui, your outline is our starting point. Dana, the thirty minutes are in, at 10:45. The agenda with names and timings follows tomorrow.', 'Alex Morgan'), { to: [RUI, DANA], cc: [MARTA, LEA], quotes: true }),
  ] },
  // Four emails between three people, the mailbox in copy of each: we never wrote. To sort.
  { subject: 'Room booking for the supplier day', emails: [
    said(KAREN, 36, lines('Hello Joël,', 'Can Halle Nord host our supplier day on 3 February? About sixty people, with Brightwater (in copy) running the afternoon.', 'Karen'), { to: [JOEL], cc: [US] }),
    said(JOEL, 33, lines('Hello Karen,', 'The 3rd is free. The large hall seats eighty; the two breakout rooms are taken until noon.', 'Joël'), { to: [KAREN], cc: [US] }),
    said(TESSA, 31, lines('Hello both,', 'Karen asked me for the catering. For sixty people I need the final number a week ahead, and access to the kitchen from 10:00.', 'Tessa'), { to: [KAREN, JOEL], cc: [US] }),
    said(KAREN, 11, lines('Thank you both, that works. Brightwater: are the breakout rooms from noon enough for your afternoon?', 'Karen'), { to: [JOEL, TESSA], cc: [US] }),
  ] },
  // Five emails between three people, two of theirs crossing each other. We answered both, and solved it.
  { subject: 'Rapport d’audit : version finale', standing: 'closed', french: true, emails: [
    said(CAMILLE, 140, lines('Bonjour,', 'Vous trouverez ci-joint nos remarques sur le rapport d’audit. Hugo, en copie, a relu la partie financière.', 'Camille Petit'), { cc: [HUGO], pdf: 'remarques-rapport.pdf' }),
    said(US, 136, lines('Bonjour à tous les deux,', 'Merci. Nous intégrons vos remarques et vous envoyons la version finale jeudi.', 'Alex Morgan'), { to: [CAMILLE], cc: [HUGO] }),
    said(HUGO, 112, 'Une remarque de plus de mon côté : le tableau 4 additionne deux exercices, il faudrait les séparer.'),
    said(CAMILLE, 111, lines('Bonjour,', 'Hugo me signale le tableau 4 : n’en tenez pas compte si cela retarde l’envoi, nous pouvons vivre avec.', 'Camille'), { cc: [HUGO] }),
    said(US, 88, lines('Bonjour,', 'Le tableau 4 est séparé en deux, sans retard. La version finale est en pièce jointe.', 'Bien cordialement,\nAlex Morgan'), { to: [CAMILLE, HUGO], pdf: 'rapport-audit-final.pdf' }),
  ] },
];
