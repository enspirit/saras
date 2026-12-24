// A file attached to what a member writes: as it is given, as it waits, and as it leaves.

/**
 * A file as a member gives it: its name, its media type, and its content in base64; or, to a new email, the file at a
 * place of an email they may see, which saras reads again from its mailbox (decision 0153).
 */
export interface FileGiven {
  name: unknown;
  type: unknown;
  content: unknown;
  email?: unknown;
  place?: unknown;
}

/** A file ready to wait: named and typed, its content in base64, and how many bytes that is. */
export interface FileToKeep {
  name: string;
  type: string;
  size: number;
  content: string;
}

/** A file ready to leave with a reply or a new email. */
export interface OutgoingFile {
  name: string;
  type: string;
  content: Buffer;
}
