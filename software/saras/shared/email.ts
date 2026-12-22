// An email, the thread it belongs to, and the boxes members see their threads in.
import type { ValueOfEmail } from './attribute.ts';
import type { FileToSend } from './file-to-send.ts';
import type { Proposal, Reply, ReplyMode } from './reply.ts';
import type { RuleKind } from './rule.ts';
import type { StepKey } from './workflow.ts';

/** Where an email stands: the step of the workflow its thread stands in (workflow.ts). */
export type EmailStatus = StepKey;

/** A box holds the threads that stand in one step. */
export type Box = StepKey;

export interface Address {
  name: string;
  address: string;
}

/** A file attached to an email. Only its description is kept, never its content: it is read again from the mailbox when asked for. */
export interface Attachment {
  name: string;
  type: string;
  size: number;
}

/**
 * Whose an email is, seen from the mailbox of its thread: us, when that mailbox sent it or received its own copy of it; internal, when
 * somebody of the organisation wrote it, by the way the organisation is told by; them otherwise (doc/7-us-and-them.md).
 */
export type Side = 'us' | 'internal' | 'them';

/** Whether an email is us: what its mark says, whether a reply may answer it, and to whom a reply to it goes. */
export const isUs = (email: { side: Side }): boolean => email.side === 'us';

/** An email as a line of a box. */
export interface EmailSummary {
  id: number;
  fromName: string;
  fromAddr: string;
  subject: string;
  /** The title a member gave its thread, shown in the place of the subject; none while nobody did. */
  title: string | null;
  date: string;
  /** Where its thread stands. */
  status: EmailStatus;
  /** Whether it was sent from the mailbox, by saras or by a mail client, rather than received. */
  sent: boolean;
  side: Side;
  snippet: string;
  /** Address of the mailbox it arrived in, and whether that mailbox is shared. */
  mailbox: string;
  shared: boolean;
  /** How it was replied to from saras, when it was. */
  replyMode: ReplyMode | null;
  /** Its values for the attributes of the organisation, by the attribute's key. */
  attributes: Record<string, ValueOfEmail>;
  /** Whether it is read, for everyone who may use its mailbox, as the mailbox has it (decision 0112). */
  read: boolean;
}

/** Where a list of emails is looked at: a box (or every box), or a board; and what is searched in it. */
export interface View {
  box?: Box | 'all';
  board?: number;
  search?: string;
}

/** The emails an action on several is for: those ticked in the list, or every email of a view, however many, named by the view rather than one by one. */
export type Selection = { ids: number[] } | { all: View };

/** What an action on several emails did: how many changed. */
export interface SelectionDone {
  changed: number;
}

/** The addresses a member has met in the emails they may see that hold what they typed: those a line of recipients offers. */
export interface KnownAddresses {
  addresses: Address[];
}

/** The most recent emails of a box, with how many each box holds. */
export interface EmailsOfBox {
  emails: EmailSummary[];
  counts: Record<Box, number>;
}

/**
 * A thread as a line of a box: its title and who began it (its first email), its text (its newest email), its values for
 * the attributes, how many emails it holds, and where it stands. `id` is the thread's, `emailId` that newest email received: the one a reply answers.
 * Its `date` is when somebody else last wrote in it, and a list is ordered by it: an answer of ours leaves the thread where it was.
 */
export interface ThreadSummary extends Omit<EmailSummary, 'id' | 'sent' | 'side' | 'read'> {
  id: number;
  /** How many of its emails are unread: none once every one is read (decision 0112). */
  unread: number;
  emailId: number;
  messages: number;
  /** When it began: the date of its first email. */
  started: string;
  /** Who wrote its newest email, the one its `snippet` is of, and when. */
  lastFromName: string;
  lastFromAddr: string;
  lastDate: string;
  /** Whether its newest email is ours: us, or internal and counted as ours by the way the organisation is told by. */
  lastIsOurs: boolean;
  /** The email before its newest, so that a card says the last two: none in a thread of one email. */
  previous: PreviousEmail | null;
  /** Whether we began it: its mailbox sent its first email, which answers none. It is then with whom that email went to, `firstTo`, and not with who wrote it. */
  firstIsOurs: boolean;
  firstTo: Address[];
  /**
   * Whether what waits to be sent for the newest email it received, the one `replyMode` is of, is as the AI wrote it with a prompt:
   * its draft, when nobody changed the proposal it started from; with no draft, the proposal put forward for it.
   */
  proposed: boolean;
  /** What changed in it since the moment asked, when that is asked and something did: see ThreadChanges. */
  changes?: ThreadChanges;
}

/** The email before the newest of a thread, as its card says it: who wrote it, whether it is ours as `lastIsOurs` says it, and how it starts. */
export interface PreviousEmail {
  fromName: string;
  fromAddr: string;
  isOurs: boolean;
  snippet: string;
}

/**
 * What changed in a thread since a moment: how many of its emails came in that are theirs, how many left that are ours, and the member
 * who sent the newest of ours from saras, when one did (an email sent from elsewhere names nobody). Moves, values and drafts are not changes.
 */
export interface ThreadChanges {
  theirs: number;
  ours: number;
  by: string | null;
}

/** The threads of a box, or of every box, most recent first, with how many threads each box holds; since a moment, how many of them changed. */
export interface ThreadsOfBox {
  threads: ThreadSummary[];
  counts: Record<Box, number>;
  /** How many of the threads asked for, whose turn it is aside, hold a reply waiting to be sent: a switch offers no drafts when there are none. */
  drafts: number;
  changed?: Record<Box, number>;
  /** What the menu says of each step, whatever was filtered or searched: how many threads stand in it, and since a moment how many changed. */
  steps?: { counts: Record<Box, number>; changed?: Record<Box, number> };
}

/** Who a reply goes to. */
export interface Recipients {
  to: string[];
  cc: string[];
}

/** One email as its reader sees it: its content, where its thread stands, who a reply would go to, its proposal and its reply. */
export interface EmailWithItsReply {
  id: number;
  /** Address of the mailbox it arrived in, and whether that mailbox is shared. */
  mailbox: string;
  shared: boolean;
  fromName: string;
  fromAddr: string;
  to: Address[];
  cc: Address[];
  /** Who got a blind copy of it: told of an email the mailbox sent, to who may use the mailbox. */
  bcc: Address[];
  subject: string;
  date: string;
  bodyText: string;
  /** Whether it can be shown as it was written: `GET /emails/:id/html` is then a document for a frame. */
  hasHtml: boolean;
  /** Whether it holds an image hosted elsewhere that is not loaded: one that shows nothing, there only to tell the sender it was opened. */
  hostedImagesHeld: boolean;
  attachments: Attachment[];
  /** Whether its files can be opened: `GET /emails/:id/attachments/:n`, the nth of the list above, from 0. */
  attachmentsOpen: boolean;
  /** Where its thread stands, and the thread itself. */
  status: EmailStatus;
  thread: number;
  /** The rule that put its thread where it stands, by its kind: none once a member moved it, or when nothing did (decision 0071). */
  sortedBy: RuleKind | null;
  /** Whether it is a newsletter, as its headers say (decision 0090): a line may speak of every newsletter. */
  newsletter: boolean;
  /** Whether it was sent from the mailbox rather than received. */
  sent: boolean;
  /** Whose it is: a reply to one that is us goes to whom it went. */
  side: Side;
  /** The prompt that suits it best, by its attributes: the one offered first to who writes. None when no prompt names an attribute it has. */
  suggestedPromptId: number | null;
  /** Its values for the attributes of the organisation, by the attribute's key. */
  attributes: Record<string, ValueOfEmail>;
  recipients: Recipients;
  /** Recipients of a reply to all. */
  recipientsAll: Recipients;
  /** The latest proposal, to resume where the member left off. */
  proposal: Proposal | null;
  reply: Reply | null;
  /** The files that wait to be sent with the reply to it (decision 0073). */
  filesToSend: FileToSend[];
}
