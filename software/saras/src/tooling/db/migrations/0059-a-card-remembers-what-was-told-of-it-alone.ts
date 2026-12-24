// What the mailbox was told of a card before it took others (decision 0157), until it is told of all of them: 'archive', 'bin' or
// 'nothing'. Separated before that, each conversation is again what the mailbox knew of it, and no email a member archived is moved.
// Null once the mailbox was told of the card, and for a thread that took none: what is so of the card is so of all it holds.
import type { Migration } from '../migrations.ts';

const sql = `ALTER TABLE threads ADD COLUMN told_alone TEXT CHECK (told_alone IN ('archive', 'bin', 'nothing'));`;

export const aCardRemembersWhatWasToldOfItAlone: Migration = { id: '0059-a-card-remembers-what-was-told-of-it-alone', sql };
