// Pure decisions about a file a member attaches to what they write (decision 0073): what is kept
// of what was given, and whether it may wait with those that already do.
import { FILES_AT_MOST, FILES_COUNT_AT_MOST } from '../../../../shared/file-to-send.ts';
import type { FileGiven, FileToKeep, OutgoingFile } from '../../model/file-to-send.ts';
import { accept, refuse } from '../../refusal.ts';
import type { Verdict } from '../../refusal.ts';

const NAME_AT_MOST = 200;
const MEDIA_TYPE = /^[\w.+-]+\/[\w.+-]+$/;
const BASE64 = /^[A-Za-z0-9+/]*={0,2}$/;

/** The name kept of a file: its last segment, without what a header cannot carry. */
export const fileName = (given: unknown): string =>
  (typeof given === 'string' ? given : '')
    .replace(/[\u0000-\u001f\u007f"]/g, '')
    .split(/[\\/]/)
    .pop()!
    .trim()
    .slice(0, NAME_AT_MOST);

/** The media type kept of a file: the one given when it is one, else that of bytes nobody named. */
export const mediaType = (given: unknown): string => (typeof given === 'string' && MEDIA_TYPE.test(given) ? given.toLowerCase() : 'application/octet-stream');

/** How many bytes a base64 text holds. */
const bytesOf = (base64: string): number => Math.floor((base64.length * 3) / 4) - (base64.endsWith('==') ? 2 : base64.endsWith('=') ? 1 : 0);

/** Whether a file may wait (AttachFileToReply, AttachFileToNewEmail), beside those that already do: each clause in the order it is checked. */
export function fileToKeep(given: FileGiven, waiting: { size: number }[]): Verdict<FileToKeep> {
  const name = fileName(given.name);
  // ReqPre: the file has a name.
  if (!name) return refuse('invalid', 'files.nameRequired');
  const content = typeof given.content === 'string' ? given.content : '';
  // ReqPre: its content is given, in base64, and holds something.
  if (!content || content.length % 4 !== 0 || !BASE64.test(content)) return refuse('invalid', 'files.empty');
  const size = bytesOf(content);
  // ReqPre: no more files wait than a message carries.
  if (waiting.length >= FILES_COUNT_AT_MOST) return refuse('invalid', 'files.tooMany', { count: FILES_COUNT_AT_MOST });
  // ReqPre: with those that wait, it is no more than a message carries.
  const total = waiting.reduce((sum, file) => sum + file.size, size);
  if (total > FILES_AT_MOST) return refuse('invalid', 'files.tooLarge', { megabytes: FILES_AT_MOST / (1024 * 1024) });
  return accept({ name, type: mediaType(given.type), size, content });
}

/** The files as they leave: their bytes. */
export const outgoing = (files: FileToKeep[]): OutgoingFile[] => files.map(({ name, type, content }) => ({ name, type, content: Buffer.from(content, 'base64') }));

/** What the email kept for what left says of its files: the name, type and size of each. */
export const attachmentsKept = (files: { name: string; type: string; size: number }[]): string => JSON.stringify(files.map(({ name, type, size }) => ({ name, type, size })));
