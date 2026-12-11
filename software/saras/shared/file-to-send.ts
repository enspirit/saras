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

/** What attaching a file tells back: the file, as it waits. */
export interface FileAttached {
  ok: true;
  file: FileToSend;
}

/** The most a message carries in files, all together, in bytes: what the mail hosts take, once encoded. */
export const FILES_AT_MOST = 15 * 1024 * 1024;

/** The most files a message carries. */
export const FILES_COUNT_AT_MOST = 20;
