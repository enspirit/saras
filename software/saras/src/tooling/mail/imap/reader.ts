// A mailbox reached by its servers, being read: one connection for the time of a fetch, on which a
// folder is listed by UID, forward from a mark or backward before a cursor, and the messages asked
// for are read in one FETCH (decision 0061). A UID is given once and in order: a message that
// enters a folder late gets one above the mark.
import { randomUUID } from 'node:crypto';
import type { ImapFlow, MessageStructureObject } from 'imapflow';
import { simpleParser } from 'mailparser';
import type { IncomingEmail, ThreadHeaders } from '../../../domain/model/email.ts';
import type { Handed, ImapCredentials, Listing, Reader, Window } from '../../../domain/model/mailbox.ts';
import { PAGE, uidMark, uidMarked } from '../marks.ts';
import { nextUidOf, withMailbox } from './connection.ts';
import { parsedToEmail } from './message.ts';
import { headersOf, sentFolderOf } from './sent.ts';
import { partsToRead, rebuilt } from './structure.ts';

/** A folder selected: its UID validity, and the UID it gives next. */
interface Selected {
  validity: string;
  next: number;
}

/** Runs `fn` with a folder of the connection selected. */
async function inFolder<T>(client: ImapFlow, folder: string, fn: (selected: Selected) => Promise<T>): Promise<T> {
  const lock = await client.getMailboxLock(folder);
  try {
    return await fn({ validity: client.mailbox ? String(client.mailbox.uidValidity) : '', next: nextUidOf(client) ?? 1 });
  } finally {
    lock.release();
  }
}

/** The UIDs of a range the window takes: since its date, and unread only when it says so. */
const uidsIn = async (client: ImapFlow, range: string, { since, unreadOnly }: Window): Promise<number[]> =>
  (await client.search({ uid: range, since, ...(unreadOnly ? { seen: false } : {}) }, { uid: true })) || [];

/** What entered the folder above a mark, the oldest first. A mark of another UID validity lists nothing, and has no end: the folder is not the one it was. */
async function since(client: ImapFlow, { validity, next }: Selected, mark: string, window: Window): Promise<Listing> {
  const above = uidMarked(validity, mark);
  if (above === null) return { ids: [], end: null, more: 0 };
  // `n:*` names the last message of a folder even when it is under n: what is not above the mark is dropped.
  const uids = (await uidsIn(client, `${above + 1}:*`, window)).filter((uid) => uid > above).sort((a, b) => a - b);
  const page = uids.slice(0, PAGE);
  const end = uids.length > PAGE ? page.at(-1)! : Math.max(next - 1, above);
  return { ids: page.map((uid) => uidMark(validity, uid)), end: uidMark(validity, end), more: uids.length - page.length };
}

/** What the folder holds at a cursor and before it, the most recent first. A cursor of another UID validity is the top of the folder as it is. */
async function before(client: ImapFlow, { validity, next }: Selected, cursor: string, window: Window): Promise<Listing> {
  const upTo = uidMarked(validity, cursor) ?? next - 1;
  if (upTo < 1) return { ids: [], end: null, more: 0 };
  const uids = (await uidsIn(client, `1:${upTo}`, window)).filter((uid) => uid <= upTo).sort((a, b) => b - a);
  const page = uids.slice(0, PAGE);
  const end = uids.length > PAGE ? uidMark(validity, page.at(-1)! - 1) : null;
  return { ids: page.map((uid) => uidMark(validity, uid)), end, more: uids.length - page.length };
}

/** The messages of the folder that have one of these Message-IDs, in one SEARCH of their header: what its server is asked for by name. */
async function answered(client: ImapFlow, { validity }: Selected, messages: string[], { since }: Window): Promise<string[]> {
  if (!messages.length) return [];
  const named = messages.map((id) => ({ header: { 'message-id': id } }));
  const uids = (await client.search({ since, ...(named.length > 1 ? { or: named } : named[0]) }, { uid: true })) || [];
  return uids.map((uid) => uidMark(validity, uid));
}

const uidsOf = (ids: string[]): number[] => ids.map((id) => Number(id.split(':')[1]));

async function threadsOf(client: ImapFlow, { validity }: Selected, ids: string[]): Promise<ThreadHeaders[]> {
  const found: ThreadHeaders[] = [];
  if (!ids.length) return found;
  for await (const msg of client.fetch(uidsOf(ids), { uid: true, envelope: true, headers: ['references'] }, { uid: true })) found.push(headersOf(validity, msg));
  return found;
}

/** How many shapes of message are read by their parts in a fetch, a command each: the messages of any other shape are read whole. */
const SHAPES = 3;

/** The messages to read by the same parts, by those parts; and those to read whole. Pure. */
export function byShape(plans: { uid: number; parts: string[] | null }[]): { shapes: Map<string, number[]>; whole: number[] } {
  const all = new Map<string, number[]>();
  for (const { uid, parts } of plans) if (parts) all.set(parts.join(','), [...(all.get(parts.join(',')) ?? []), uid]);
  const shapes = new Map([...all].sort(([, a], [, b]) => b.length - a.length).slice(0, SHAPES));
  const light = new Set([...shapes.values()].flat());
  return { shapes, whole: plans.filter(({ uid }) => !light.has(uid)).map(({ uid }) => uid) };
}

type Read = { uid: number; email: IncomingEmail };

/** Whether the mailbox has a message read: it flags it \Seen (decision 0112). */
const seen = (flags: Set<string> | undefined): boolean => Boolean(flags?.has('\\Seen'));

/** These messages whole, in one FETCH. */
async function wholeOf(client: ImapFlow, validity: string, uids: number[]): Promise<Read[]> {
  const read: Read[] = [];
  if (!uids.length) return read;
  for await (const msg of client.fetch(uids, { uid: true, source: true, internalDate: true, flags: true }, { uid: true })) {
    if (msg.source) read.push({ uid: msg.uid, email: { ...parsedToEmail(await simpleParser(msg.source), uidMark(validity, msg.uid), msg.internalDate), read: seen(msg.flags) } });
  }
  return read;
}

/** These messages, which carry files: their headers and the parts a member is shown, in one FETCH, and nothing of the files. */
async function lightOf(client: ImapFlow, validity: string, uids: number[], parts: string[], structures: Map<number, MessageStructureObject>): Promise<Read[]> {
  const read: Read[] = [];
  for await (const msg of client.fetch(uids, { uid: true, headers: true, bodyParts: parts, internalDate: true, flags: true }, { uid: true })) {
    const message = rebuilt(msg.headers ?? Buffer.alloc(0), structures.get(msg.uid)!, msg.bodyParts ?? new Map(), `saras-${randomUUID()}`);
    read.push({ uid: msg.uid, email: { ...parsedToEmail(await simpleParser(message), uidMark(validity, msg.uid), msg.internalDate), read: seen(msg.flags) } });
  }
  return read;
}

/**
 * These messages: their structure first, in one FETCH; then those that carry no file to spare, whole, in one; and those that do, by
 * their parts, in one for each shape. Five commands at most, whatever the number of messages, and no byte of a file.
 */
async function read(client: ImapFlow, { validity }: Selected, ids: string[]): Promise<Handed> {
  if (!ids.length) return { emails: [], wait: null };
  const structures = new Map<number, MessageStructureObject>();
  for await (const msg of client.fetch(uidsOf(ids), { uid: true, bodyStructure: true }, { uid: true })) if (msg.bodyStructure) structures.set(msg.uid, msg.bodyStructure);
  const { shapes, whole } = byShape(uidsOf(ids).map((uid) => ({ uid, parts: partsToRead(structures.get(uid)) })));
  const read = await wholeOf(client, validity, whole);
  for (const [parts, uids] of shapes) read.push(...(await lightOf(client, validity, uids, parts.split(','), structures)));
  return { emails: read.sort((a, b) => a.uid - b.uid).map(({ email }) => email), wait: null };
}

const readerOn = (client: ImapFlow): Reader => ({
  // A UID is given once and in order: nothing enters a folder under its mark.
  proven: true,
  sentFolder: async () => (await sentFolderOf(client)) ?? null,
  top: (folder) => inFolder(client, folder, async ({ validity, next }) => uidMark(validity, next - 1)),
  listSince: (folder, mark, window) => inFolder(client, folder, (selected) => since(client, selected, mark, window)),
  listBefore: (folder, cursor, window) => inFolder(client, folder, (selected) => before(client, selected, cursor, window)),
  listAnswered: (folder, { messages }, window) => inFolder(client, folder, (selected) => answered(client, selected, messages, window)),
  threadsOf: (folder, ids) => inFolder(client, folder, (selected) => threadsOf(client, selected, ids)),
  read: (folder, ids) => inFolder(client, folder, (selected) => read(client, selected, ids)),
});

/** Reads the mailbox on one connection, for the time of `fn`. */
export const reading = <T>(cfg: ImapCredentials, fn: (reader: Reader) => Promise<T>): Promise<T> => withMailbox(cfg, (client) => fn(readerOn(client)));
