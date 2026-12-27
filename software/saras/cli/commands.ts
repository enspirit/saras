// The commands of the tool: each asks the server, and answers with what is printed.
import { mkdir, readFile as readLocal, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { text } from 'node:stream/consumers';
import { Said, listAttributes, listThreads, proposeReply, readBoard, readEmail, readFile, readKey, readThread, setValue } from './asking.ts';
import { answered, conversationOf, lineOf, valueNamed } from './shortening.ts';
import type { Conversation } from './shortening.ts';
import { HELP, boardTold, conversationTold, fileNamed, listTold } from './telling.ts';
import type { BoardOpened } from './telling.ts';

export interface Asked {
  words: string[];
  full: boolean;
  json: boolean;
  most?: string;
}

const told = <T>(json: boolean, answer: T, inWords: (answer: T) => string): string => (json ? JSON.stringify(answer, null, 2) : inWords(answer));

/** The number of a conversation, as `list` tells it. */
function numbered(word: string | undefined): number {
  if (!word || !/^\d+$/.test(word)) throw new Said('Which conversation? Give its number, as "list" tells it.');
  return Number(word);
}

/** What the key opens, and what it may set. */
async function opened(): Promise<BoardOpened> {
  const [key, { name }, attributes] = await Promise.all([readKey(), readBoard(), listAttributes()]);
  return { board: name, expiresAt: key.expiresAt, maySet: attributes.filter((attribute) => key.attributes.includes(attribute.key)) };
}

const board = async ({ json }: Asked): Promise<string> => told(json, await opened(), boardTold);

/** How many conversations are told when it is not said. */
const TOLD = 30;

async function list({ words, json, most = String(TOLD) }: Asked): Promise<string> {
  if (!/^[1-9]\d*$/.test(most)) throw new Said('--most takes a number.');
  const [threads, attributes] = await Promise.all([listThreads(words.join(' ')), listAttributes()]);
  return told(json, { conversations: threads.slice(0, Number(most)).map((thread) => lineOf(thread, attributes)), total: threads.length }, listTold);
}

/** A conversation with the text of its emails, asked for one after the other. */
async function conversation(id: number, whole: boolean): Promise<Conversation> {
  const [lines, attributes] = await Promise.all([readThread(id), listAttributes()]);
  const emails = [];
  for (const line of lines) emails.push(await readEmail(line.id));
  return conversationOf(id, lines[0]!.title ?? lines[0]!.subject, emails, attributes, whole);
}

const read = async ({ words: [id], full, json }: Asked): Promise<string> => told(json, await conversation(numbered(id), full), conversationTold);

/** Saves a file, readable by nobody else and never run; one saved before is left as it is. */
async function save(path: string, content: () => Promise<Buffer>): Promise<string> {
  const written = await writeFile(path, await content(), { flag: 'wx', mode: 0o600 }).then(() => true, (error: NodeJS.ErrnoException) => {
    if (error.code === 'EEXIST') return false;
    throw error;
  });
  return written ? path : `${path} (already there)`;
}

async function files({ words: [id, folder = `conversation-${id}`], json }: Asked): Promise<string> {
  const { emails } = await conversation(numbered(id), false);
  const attached = emails.flatMap((email) => email.files.map(({ name }, index) => ({ email: email.id, index, name })));
  if (attached.length) await mkdir(folder, { recursive: true });
  const saved: string[] = [];
  for (const { email, index, name } of attached) saved.push(await save(join(folder, fileNamed(email, index, name)), () => readFile(email, index)));
  return told(json, saved, () => saved.join('\n') || 'This conversation has no file.');
}

async function draft({ words: [id, file = '-'], json }: Asked): Promise<string> {
  const { id: email } = answered(await readThread(numbered(id)));
  await proposeReply(email, file === '-' ? await text(process.stdin) : await readLocal(file, 'utf8'));
  return told(json, { ok: true }, () => 'Proposed. A person will read it, and send it or not.');
}

/** A value for the whole conversation, given through one of its emails; the property and the value named as `board` tells them. */
async function set({ words: [id, named = '', ...value], json }: Asked): Promise<string> {
  const thread = numbered(id);
  const { maySet } = await opened();
  const attribute = maySet.find(({ key, name }) => key === named || name.toLowerCase() === named.toLowerCase());
  if (!attribute) throw new Said(maySet.length ? `Set what? This key may set: ${maySet.map(({ name }) => name).join(', ')}.` : 'This key may set nothing.');
  const given = value.join(' ');
  const wanted = given === 'none' ? null : valueNamed(attribute, given);
  if (wanted === undefined) throw new Said(`${attribute.name} takes: ${attribute.values.map(({ label }) => label).join(', ')}, or none.`);
  await setValue(answered(await readThread(thread)).id, attribute.key, wanted);
  return told(json, { ok: true }, () => 'Set.');
}

export const COMMANDS: Record<string, (asked: Asked) => Promise<string>> = { board, list, read, files, draft, set, help: async () => HELP };
