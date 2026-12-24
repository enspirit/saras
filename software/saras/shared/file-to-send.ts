// A file a member attached to what they write, a reply or a new email, which waits to be sent with it (decision 0073).

/** A file that waits to be sent, as who writes is told it: never its content. */
export interface FileToSend {
  id: number;
  name: string;
  /** Its media type, as the browser said it. */
  type: string;
  /** Its size, in bytes. */
  size: number;
}

/** A file as the browser gives it: its name, its media type, and its content in base64. */
export interface FileInBase64 {
  name: string;
  type: string;
  content: string;
}

/** A file of an email, by its place among the email's attachments: saras reads it again from the mailbox, to forward it (decision 0153). */
export interface FileOfEmail {
  email: number;
  place: number;
  /** The name the email lists it under, kept when the mailbox gives it none. */
  name: string;
}

/** What attaching a file tells back: the file, as it waits. */
export interface FileAttached {
  ok: true;
  file: FileToSend;
  /** Of a file of a new email: the number of that new email, begun for the file when nothing was written of it yet. */
  id?: number;
}

/**
 * The most a message carries in files, all together, in bytes: what Gmail and Microsoft 365 take, whose messages are 35 MB at
 * most once their files are encoded. A mail server that takes less refuses the message, which is then a draft again that says so.
 */
export const FILES_AT_MOST = 25 * 1024 * 1024;

/** The most files a message carries. */
export const FILES_COUNT_AT_MOST = 20;
