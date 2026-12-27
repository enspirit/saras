// What operations act in and on behalf of.
import type { Config } from '../tooling/config.ts';
import type { Vault } from '../tooling/crypto.ts';
import type { Db, Sql } from '../tooling/db.ts';
import type { MailService } from '../tooling/mail/mail-service.ts';
import type { Postman } from '../tooling/postman.ts';
import type { Llm } from './model/llm.ts';
import type { Key } from './model/key.ts';
import type { MembershipRow, UserRow } from './model/member.ts';
import type { OrganizationRow } from './model/organization.ts';
import type { Attempts } from './access/computations/access.ts';
import type { Sync } from './mailboxes/fetch-mailbox.ts';

/** The other agents and the stores an operation may reach: the database, the mailboxes, the LLM. */
export interface Reach {
  db: Db;
  mail: MailService;
  llm: Llm;
  vault: Vault;
  config: Config;
}

/** The same, with what this running server keeps in memory only: several servers on one database do not share it. */
export interface World extends Reach {
  /** Wrong guesses of passwords and invitation links, per origin. */
  attempts: Map<string, Attempts>;
  /** The fetching of mailboxes: one at a time per mailbox, whoever asks. */
  fetching: Sync;
  /** The server's own outgoing mail, when it was given one. */
  postman: Postman;
}

/**
 * The world as an operation the runner runs in a transaction reaches it (domain/operation.ts):
 * the state, through that transaction, and nothing outside saras: no mailbox, no LLM, no mail of
 * the server's own, no fetching.
 */
export interface Transacted {
  db: Sql;
  vault: Vault;
  config: Config;
  attempts: Map<string, Attempts>;
}

/** Of the database, what opens a transaction or holds a key: no statement is run on it but in a transaction. */
export type Units = Pick<Db, 'transaction' | 'hold' | 'holdIfFree'>;

/**
 * The world as an operation that takes its transactions itself reaches it: all of it, and of the
 * database its units only. What it reads and writes together, it does in one transaction; what it
 * asks of a mailbox, the LLM or a mail host, it asks between two.
 */
export type Untransacted = Omit<World, 'db'> & { db: Units };

/** The same, of what the fetching of mailboxes is made with: the world holds it, so it is made before. */
export type UntransactedReach = Omit<Reach, 'db'> & { db: Units };

export const createWorld = (reach: Reach, fetching: Sync, postman: Postman): World => ({ ...reach, attempts: new Map(), fetching, postman });

/**
 * Who an operation is performed by: a person, the organisation they act in, and their
 * membership of it, which says their role there. A role is read from the membership, never
 * from the person.
 */
export interface Actor {
  member: UserRow;
  membership: MembershipRow;
  organization: OrganizationRow;
  /** The key they ask with, when it is not a session: an AI agent of theirs asks, and reaches the board of the key alone. */
  key?: Key;
}
