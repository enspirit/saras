// The conversations of the demo in French: those of ./english.ts, one for one and in the same order,
// as a small consultancy of Namur would have them. What each is there to show is said there.
import { GENERATED, NEWSLETTER, US, lines, said } from '../conversation.ts';
import type { Conversation, Party } from '../conversation.ts';

const THOMAS: Party = { name: 'Thomas Vidal', address: 'thomas@atelier-vidal.example' };
const COMPTA: Party = { name: 'Comptabilité Nordvent', address: 'comptabilite@nordvent.example' };
const LETTRE: Party = { name: 'La Lettre du Conseil', address: 'lettre@conseil-hebdo.example' };
const RAIL: Party = { name: 'Billets de train', address: 'no-reply@rail.example' };
const HEBERGEUR: Party = { name: 'Hébergement Nuage', address: 'facturation@hebergeur.example' };
const PIERRE: Party = { name: 'Pierre Lenoir', address: 'pierre@lenoir-formation.example' };
const GAUTHIER: Party = { name: 'Gauthier Collin', address: 'gauthier@groupe-collin.example' };
const CLAIRE: Party = { name: 'Claire Fontaine', address: 'claire@fontaine-associes.example' };
const NORA: Party = { name: 'Nora Hallet', address: 'nora@grisval.example' };
const MAELLE: Party = { name: 'Maëlle Dupuis', address: 'maelle@dupuis-nord.example' };
const HELENE: Party = { name: 'Hélène Becker', address: 'helene@becker-partenaires.example' };
const BENOIT: Party = { name: 'Benoît Arnould', address: 'benoit@arnould-lab.example' };
const DANIEL: Party = { name: 'Daniel Mercier', address: 'daniel@mercier-alimentaire.example' };
const OLIVIER: Party = { name: 'Olivier Renard', address: 'olivier@renard-avocats.example' };
const LUCIE: Party = { name: 'Lucie Marchand', address: 'lucie@marchand-fils.example' };
const GARANCE: Party = { name: 'Garance Oudin', address: 'garance@quai-ouest.example' };
const VICTOR: Party = { name: 'Victor Stern', address: 'victor@pilote-croissance.example' };
const KATIA: Party = { name: 'Katia Brandt', address: 'katia@forgeleads.example' };

const CAMILLE = 'Bien cordialement,\nCamille Martin\nEauvive Conseil';

/** Just arrived, or never sorted: nobody said whose turn it is. */
const TO_SORT: Conversation[] = [
  { subject: 'Les actus de la semaine', emails: [
    said(LETTRE, 2, lines('Au sommaire : la facturation électronique, trois retours d’expérience, et l’agenda du mois.', 'Se désabonner.'), { headers: NEWSLETTER }),
  ] },
  { subject: 'Votre billet Bruxelles – Paris, 14 janvier', emails: [
    said(RAIL, 8, lines('Votre réservation est confirmée. Votre billet est disponible dans votre compte.', 'Ceci est un message automatique, merci de ne pas y répondre.')),
  ] },
  { subject: 'Reçu de votre paiement de décembre', emails: [
    said(HEBERGEUR, 20, lines('Nous avons bien reçu votre paiement de 48,00 EUR pour le mois de décembre.', 'Merci.'), { headers: GENERATED }),
  ] },
  { subject: 'Devis pour une formation de deux jours en janvier', emails: [
    said(THOMAS, 3, lines('Bonjour,', 'Nous aimerions organiser une formation de deux jours pour huit chefs de chantier en janvier, dans nos locaux à Liège. Pouvez-vous nous envoyer un devis, et nous dire quelles dates vous conviendraient ?', 'Bien à vous,\nThomas Vidal\nAtelier Vidal')),
  ] },
  { subject: 'Facture 2026-118 : une question sur la ligne 3', emails: [
    said(COMPTA, 6, lines('Bonjour,', 'Nous avons bien reçu la facture 2026-118. La ligne 3 facture deux jours de préparation, alors que le bon de commande en mentionne un et demi. Pouvez-vous nous confirmer ce qui est exact, ou nous envoyer une facture corrigée ?', 'Merci d’avance,\nLa comptabilité de Nordvent'), { pdf: 'facture-2026-118.pdf' }),
  ] },
  { subject: 'Suite à notre proposition', emails: [
    said(US, 260, lines('Bonjour Monsieur Collin,', 'Vous trouverez en pièce jointe la proposition dont nous avons parlé : trois jours sur site, en deux visites.', CAMILLE), { pdf: 'proposition-collin.pdf' }),
    said(US, 110, lines('Bonjour Monsieur Collin,', 'Un petit mot pour savoir si vous avez eu le temps de lire la proposition. Je l’adapte volontiers.', 'Camille Martin')),
    said(GAUTHIER, 5, lines('Bonjour Camille,', 'Pardon pour ce silence, le trimestre a été chargé. La proposition est approuvée telle quelle. Envoyez-moi le contrat et nous signons cette semaine.', 'Gauthier Collin'), { quotes: true }),
  ] },
  { subject: 'Code Wi-Fi de la salle de formation', emails: [
    said(PIERRE, 27, lines('Bonjour,', 'Nous sommes dans la salle de formation et personne n’a le code du Wi-Fi. L’avez-vous encore de la dernière fois ?', 'Pierre')),
    said(US, 26.5, lines('Il est sur le tableau blanc de l’accueil : invite-lenoir / Automne2026.', 'Envoyé de mon téléphone')),
  ] },
];

/** In our camp: the next move is ours, whoever wrote last. */
const OURS: Conversation[] = [
  { subject: 'Devis signé à recevoir avant vendredi', standing: 'ours', topic: 2, priority: 1, emails: [
    said(CLAIRE, 20, lines('Bonjour,', 'Merci pour la proposition d’atelier. Notre conseil d’administration se réunit vendredi matin et j’aimerais lui présenter le devis signé. Pourriez-vous m’envoyer la version définitive, avec les deux séances supplémentaires dont nous avons parlé, pour jeudi soir ?', 'Bien à vous,\nClaire Fontaine')),
  ] },
  { subject: 'Accès pour deux nouveaux collègues', standing: 'ours', topic: 3, emails: [
    said(NORA, 30, lines('Bonjour,', 'Deux collègues nous rejoignent lundi : Farah Idrissi et Tom Wauters. Pourriez-vous créer leurs comptes sur la plateforme de formation d’ici là, avec les mêmes droits que les miens ?', 'Merci,\nNora')),
    said(US, 28, lines('Bonjour Nora,', 'C’est noté. Nous créons les deux comptes demain et nous vous le confirmons ici dès qu’ils peuvent se connecter.', CAMILLE), { quotes: true }),
  ] },
  { subject: 'Dates pour l’atelier de janvier', standing: 'ours', topic: 4, emails: [
    said(MAELLE, 26, lines('Bonjour,', 'Pour l’atelier de janvier, le 14 et le 21 nous conviennent tous les deux. Le 21 serait mieux pour l’équipe de Lille. Que préférez-vous ?', 'Maëlle')),
    said(US, 1.5, lines('Bonjour Maëlle,', 'Le 21 nous convient aussi, gardons cette date.', 'Il nous manque une chose avant de réserver la formatrice : combien de personnes participeront, et préférez-vous un seul groupe sur la journée ou deux groupes d’une demi-journée ?', CAMILLE), { quotes: true }),
  ] },
  { subject: 'Bon de commande pour l’audit de mars', standing: 'ours', topic: 1, priority: 1, emails: [
    said(HELENE, 75, lines('Bonjour,', 'L’audit de mars est approuvé de notre côté. Merci de nous envoyer votre facture pour le premier acompte, afin que nous puissions la régler avant la fin du mois.', 'Bien cordialement,\nHélène Becker')),
    said(US, 70, lines('Bonjour Madame Becker,', 'Merci, c’est une bonne nouvelle. Il nous faut deux choses pour établir la facture : à laquelle de vos deux sociétés doit-elle être adressée, et y a-t-il un numéro de bon de commande à mentionner ?', CAMILLE), { quotes: true }),
    said(HELENE, 9, lines('Bonjour,', 'Merci de l’adresser à Becker & Partenaires Holding, et non à la société de conseil. Le bon de commande porte le numéro BC-4471, vous le trouverez en pièce jointe. Notre comptabilité clôture le 28 : il nous faudrait la facture pour mercredi.', 'Hélène Becker'), { quotes: true, pdf: 'BC-4471.pdf' }),
  ] },
];

/** In their camp: we wait for them, whoever wrote last. */
const THEIRS: Conversation[] = [
  { subject: 'Supports de la séance de la semaine dernière', standing: 'waiting', topic: 3, emails: [
    said(BENOIT, 70, lines('Bonjour,', 'Pourriez-vous nous transmettre les supports de la séance de la semaine dernière ? Deux personnes ont manqué l’après-midi.', 'Benoît')),
    said(US, 66, lines('Bonjour Benoît,', 'Les voici : https://fichiers.eauvive.example/seances/arnould-2.pdf', 'Une question pour le prochain groupe : lequel des deux exercices souhaitez-vous que nous retravaillions, l’entretien ou le jeu de rôle ?', 'Camille'), { quotes: true }),
  ] },
  { subject: 'Un atelier pour vos nouveaux chefs d’équipe', standing: 'waiting', topic: 2, emails: [
    said(US, 200, lines('Bonjour Monsieur Mercier,', 'Maëlle Dupuis m’a suggéré de vous écrire. Nous animons des ateliers pour les équipes qui accueillent de nouveaux responsables, et elle pensait que le moment pouvait convenir à Mercier Alimentaire.', 'Un court échange la semaine prochaine vous intéresserait-il ?', CAMILLE)),
    said(DANIEL, 150, lines('Bonjour,', 'Merci de votre message, et oui, le moment est bien choisi : nous avons promu six chefs d’équipe en septembre. Pourriez-vous m’envoyer un descriptif d’une page et une fourchette de prix avant que nous en parlions ?', 'Daniel Mercier'), { quotes: true }),
    said(US, 140, lines('Bonjour Monsieur Mercier,', 'Voici le descriptif, avec le prix pour un groupe de six à dix personnes. Préférez-vous une journée complète, ou deux matinées à une semaine d’intervalle ?', CAMILLE), { quotes: true, pdf: 'descriptif-atelier.pdf' }),
    said(DANIEL, 90, lines('Bonjour,', 'Merci, cela correspond à ce que nous cherchons. Je ne peux pas choisir la formule seul : je la présente à notre directrice des ressources humaines le 18 et je reviens vers vous aussitôt avec sa réponse.', 'Daniel Mercier'), { quotes: true }),
  ] },
  { subject: 'Contrat de prestation : deux remarques', standing: 'waiting', topic: 2, priority: 1, emails: [
    said(OLIVIER, 120, lines('Bonjour,', 'Vous trouverez en pièce jointe le contrat annoté. Deux points : la clause de confidentialité (article 7) nous paraît trop large, et le délai de paiement devrait être de 30 jours fin de mois. Qu’en pensez-vous ?', 'Bien cordialement,\nOlivier Renard'), { pdf: 'contrat-annote.pdf' }),
    said(US, 100, lines('Bonjour Maître Renard,', 'Trente jours fin de mois nous conviennent. Pour l’article 7, nous pouvons limiter la confidentialité à trois ans après la fin du contrat, au lieu de la laisser sans limite. Cela conviendrait-il à votre cliente ?', CAMILLE), { quotes: true }),
    said(OLIVIER, 4, lines('Bonjour,', 'Trois ans nous conviennent. Envoyez-nous la version modifiée et nous la ferons signer cette semaine.', 'Olivier Renard'), { quotes: true }),
  ] },
];

/** Solved, and archived: nothing is expected of anybody. */
const CLOSED: Conversation[] = [
  { subject: 'Adresse de facturation à corriger', standing: 'closed', topic: 1, emails: [
    said(LUCIE, 96, lines('Bonjour,', 'Notre siège a déménagé : merci d’adresser vos prochaines factures au 14 rue des Tanneurs, 5000 Namur. Le numéro de TVA ne change pas.', 'Bien à vous,\nLucie Marchand')),
    said(US, 94, lines('Bonjour Madame Marchand,', 'C’est corrigé : la prochaine facture partira à la nouvelle adresse.', CAMILLE), { quotes: true }),
  ] },
  { subject: 'Parking le jour de l’audit', standing: 'closed', topic: 4, emails: [
    said(GARANCE, 120, lines('Bonjour,', 'Votre équipe viendra-t-elle en voiture le 12 ? Je peux réserver deux places au parking des visiteurs si vous me donnez les plaques.', 'Garance')),
    said(US, 118, lines('Bonjour Garance,', 'Oui, une seule voiture : 1-KXB-482. Une place suffit.', 'Merci,\nCamille')),
    said(GARANCE, 117, 'Parfait, c’est réservé. À bientôt, le 12 !', { quotes: true }),
  ] },
  { subject: 'Une occasion de partenariat pour votre cabinet', standing: 'dropped', emails: [
    said(VICTOR, 180, lines('Bonjour,', 'J’aide des cabinets de conseil comme le vôtre à doubler leurs demandes entrantes en 90 jours. Auriez-vous 15 minutes cette semaine pour un court échange ?', 'Victor Stern\nPilote Croissance')),
    said(US, 170, lines('Bonjour Monsieur Stern,', 'Merci, mais ce n’est pas ce que nous recherchons pour le moment.', 'Bien cordialement,\nCamille Martin')),
  ] },
  { subject: 'Une courte démonstration de notre outil ?', standing: 'dropped', emails: [
    said(KATIA, 130, lines('Bonjour,', 'ForgeLeads trouve les acheteurs qui cherchent des consultants en ce moment même. Puis-je vous le montrer en 20 minutes ?', 'Katia Brandt')),
    said(KATIA, 60, 'Je me permets de remonter ce message en haut de votre boîte. Jeudi vous conviendrait-il ?', { quotes: true }),
  ] },
];

export const FRENCH: Conversation[] = [...TO_SORT, ...OURS, ...THEIRS, ...CLOSED].map((conversation) => ({ ...conversation, french: true }));
