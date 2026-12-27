// The commands of the tool: each asks the server, and answers with what is printed.
import { mkdir, readFile as readLocal, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { text } from 'node:stream/consumers';
import { Said, listConversations, proposeReply, readBoard, readConversation, readFile, setValue } from './asking.ts';
import { HELP, boardTold, conversationTold, fileNamed, listTold } from './telling.ts';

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

const board = async ({ json }: Asked): Promise<string> => told(json, await readBoard(), boardTold);

const list = async ({ words, json, most }: Asked): Promise<string> => told(json, await listConversations(words.join(' '), most), listTold);

const read = async ({ words: [id], full, json }: Asked): Promise<string> => told(json, await readConversation(numbered(id), full), conversationTold);

/** Saves a file, readable by nobody else and never run; one saved before is left as it is. */
async function save(path: string, content: () => Promise<Buffer>): Promise<string> {
  const written = await writeFile(path, await content(), { flag: 'wx', mode: 0o600 }).then(() => true, (error: NodeJS.ErrnoException) => {
    if (error.code === 'EEXIST') return false;
    throw error;
  });
  return written ? path : `${path} (already there)`;
}

async function files({ words: [id, folder = `conversation-${id}`], json }: Asked): Promise<string> {
  const { emails } = await readConversation(numbered(id), false);
  const attached = emails.flatMap((email) => email.files.map(({ name }, index) => ({ email: email.id, index, name })));
  if (attached.length) await mkdir(folder, { recursive: true });
  const saved: string[] = [];
  for (const { email, index, name } of attached) saved.push(await save(join(folder, fileNamed(email, index, name)), () => readFile(email, index)));
  return told(json, saved, () => saved.join('\n') || 'This conversation has no file.');
}

async function draft({ words: [id, file = '-'], json }: Asked): Promise<string> {
  const conversation = numbered(id);
  await proposeReply(conversation, file === '-' ? await text(process.stdin) : await readLocal(file, 'utf8'));
  return told(json, { ok: true }, () => 'Proposed. A person will read it, and send it or not.');
}

/** SetDelegatedValue, the attribute named as `board` tells it. */
async function set({ words: [id, named = '', ...value], json }: Asked): Promise<string> {
  const conversation = numbered(id);
  const { maySet } = await readBoard();
  const attribute = maySet.find(({ key, name }) => key === named || name.toLowerCase() === named.toLowerCase());
  if (!attribute || !value.length) throw new Said(maySet.length ? `Set what? This key may set: ${maySet.map(({ name }) => name).join(', ')}.` : 'This key may set nothing.');
  const given = value.join(' ');
  await setValue(conversation, attribute.key, given === 'none' ? null : given);
  return told(json, { ok: true }, () => 'Set.');
}

export const COMMANDS: Record<string, (asked: Asked) => Promise<string>> = { board, list, read, files, draft, set, help: async () => HELP };
