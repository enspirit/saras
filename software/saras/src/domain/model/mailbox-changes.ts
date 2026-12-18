// What saras asks a mailbox to change of the messages of a thread: where cases put them (decision 0100), and whether a member read
// them (decision 0112); and where a message is once a host moved it.

/** A message a move put elsewhere: its Message-ID, the number the host gives it now, and the folder it is in. */
export interface Relocated {
  messageId: string;
  providerId: string;
  folder: string;
}

/** The messages of a thread, where a mailbox is to find them: in the folder watched, or in the one saras archives in. */
export interface MessagesOfThread {
  /** The Message-IDs of the emails, which IMAP and Graph find them by; and the numbers the host gave them, which Gmail is asked by (decision 0111). */
  messageIds: string[];
  providerIds: string[];
  /** The folder watched, by its provider id. */
  watched: string;
  /** The folder an IMAP mailbox archives in; null where the mailbox has its own. */
  archiveFolder: string | null;
}

/** What a mailbox is asked when a member reads a thread, or wants it read again: its messages marked read, or unread (decision 0112). */
export interface MailboxMarking extends MessagesOfThread {
  read: boolean;
}

/**
 * What a mailbox is asked: the messages of a thread, by their Message-ID, archived, put back in the folder watched,
 * from the folder it archives in, or put in its bin, from either (decision 0100): nothing is erased. A message the mailbox no longer
 * has is passed.
 */
export interface MailboxChange extends MessagesOfThread {
  archive: boolean;
  back: boolean;
  trash: boolean;
}
