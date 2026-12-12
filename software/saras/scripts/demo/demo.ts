// A demo: an organisation, held by a seed of software/storage, and what its mailbox holds once
// `emb run demo` connected it. There are three (./demos.ts): one of threads of every shape, in two
// languages, for who works on the interface; and one in English and one in French alone, for who
// shows saras to somebody.
import type { Conversation, Standing } from './conversation.ts';
import type { Writings } from './writing.ts';

/** The organisation of a demo, as its administrator set it up: everything of it is in one language. */
export interface Organisation {
  /** The language its administrator reads the interface in, and saras named what the organisation started with in. */
  language: 'en' | 'fr';
  name: string;
  member: { name: string; signature: string };
  /** The name saras gave the priority the organisation started with. */
  priority: string;
  topic: { name: string; kind: 'choice'; values: { label: string; color: string }[] };
  /** The name of the attribute that says which member takes care of a thread. */
  who: string;
  /** The names of its two boards: what is urgent, and what is of the first topic. */
  boards: { urgent: string; firstTopic: string };
}

/** What a demo keeps of the twenty sample emails the mailbox starts with. */
export interface Samples {
  /** Where a few of them stand, by their subject; the others are still to sort. */
  sorted: Record<string, Standing>;
  /** The words an email speaks of a value with, by which attribute and the place of the value among its values. */
  spokenOf: { topic: string[][]; priority: string[][] };
}

export interface Demo {
  organisation: Organisation;
  /** The conversations its mailbox is given. */
  conversations: Conversation[];
  /** What it keeps of the sample emails of the mailbox. A demo in one language keeps none: they are in two, and are taken away. */
  samples?: Samples;
  /** A reply a member began and left: it waits as a draft, with a passage still to complete. */
  begun: { subject: string; html: string };
  /** What a member wrote from saras: a file on the reply begun, an email that answers none and was sent, and one that waits as a draft. */
  written: Writings;
}
