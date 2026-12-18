// A message as the stand-ins of the mail hosts hold it, and what they count of what they are
// asked: the calls, and what Google counts them as (its quota units).

export interface Held {
  id: string;
  /** The host's own thread: Gmail's threadId, Graph's conversationId. */
  thread: string;
  /** When the host received it. */
  at: Date;
  /** The folder watched, or the one of what was sent. */
  folder: 'watched' | 'sent';
  subject: string;
  messageId: string;
  inReplyTo?: string;
  read?: boolean;
  /** Written by the mailbox's own address, as what it sent is: a copy to itself, or an application sending in its name. */
  fromMe?: boolean;
}

/** What a host was asked in a turn: every request, those that listed, the messages it handed over whole, and Google's units. */
export interface Spent {
  calls: number;
  lists: number;
  read: number;
  units: number;
}

export const nothingSpent = (): Spent => ({ calls: 0, lists: 0, read: 0, units: 0 });

/** A received message, of a subject, some hours ago. */
export const received = (subject: string, hoursAgo: number, more: Partial<Held> = {}): Held => ({
  id: `id-${subject}`,
  thread: `thread-${subject}`,
  at: new Date(Date.now() - hoursAgo * 3_600_000),
  folder: 'watched',
  subject,
  messageId: `<${subject}@client.example>`,
  ...more,
});

/** A message the mailbox sent, in a thread. */
export const sentIn = (subject: string, thread: string, hoursAgo: number, more: Partial<Held> = {}): Held => ({
  ...received(subject, hoursAgo, { folder: 'sent', messageId: `<${subject}@corp.example>`, thread, ...more }),
});
