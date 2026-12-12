// A file attached to what a member writes: as it is given, as it waits, and as it leaves.

/** A file as a member gives it: its name, its media type, and its content in base64. */
export interface FileGiven {
  name: unknown;
  type: unknown;
  content: unknown;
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
