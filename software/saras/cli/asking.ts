// What the command-line tool asks the server: the API of the interface, which the key to a board it was given lets it call in part. Plain Node.js: an agent runs it where it works.
import type { Attribute } from '../shared/attribute.ts';
import type { BoardKey } from '../shared/board-key.ts';
import type { Board } from '../shared/board.ts';
import type { EmailSummary, EmailWithItsReply, ThreadSummary, ThreadsOfBox } from '../shared/email.ts';

/** What is said to whoever runs the tool, in place of a stack. */
export class Said extends Error {}

/** Where the server is and what opens it, as the environment says. A key travels encrypted, unless the server is this machine. */
export function accessOf({ SARAS_URL: url, SARAS_KEY: key }: NodeJS.ProcessEnv): { origin: string; key: string } {
  if (!url || !key) throw new Said('Set SARAS_URL, the address of the server, and SARAS_KEY, the key to a board made there under Settings, AI agents.');
  if (!URL.canParse(url)) throw new Said(`SARAS_URL is no address: ${url}`);
  const { protocol, hostname, origin } = new URL(url);
  const here = ['localhost', '127.0.0.1', '[::1]'].includes(hostname);
  if (protocol !== 'https:' && !(protocol === 'http:' && here)) throw new Said('SARAS_URL must begin with https://: the key would travel in clear.');
  return { origin, key };
}

async function refusalOf(answer: Response): Promise<Said> {
  const { error } = (await answer.json().catch(() => ({}))) as { error?: string };
  return new Said(error ?? `The server answered ${answer.status}.`);
}

async function ask(method: string, path: string, body?: unknown): Promise<Response> {
  const { origin, key } = accessOf(process.env);
  const headers = { authorization: `Bearer ${key}`, ...(body === undefined ? {} : { 'content-type': 'application/json' }) };
  const answer = await fetch(`${origin}/api${path}`, { method, headers, redirect: 'error', body: body === undefined ? undefined : JSON.stringify(body) }).catch(() => {
    throw new Said(`${origin} cannot be reached.`);
  });
  if (!answer.ok) throw await refusalOf(answer);
  return answer;
}

const told = async <T>(path: string): Promise<T> => (await ask('GET', path)).json() as Promise<T>;

export const readKey = async (): Promise<BoardKey> => (await told<BoardKey[]>('/board-keys'))[0]!;
export const readBoard = async (): Promise<Board> => (await told<Board[]>('/boards'))[0]!;
export const listAttributes = (): Promise<Attribute[]> => told('/attributes');
export const listThreads = async (search: string): Promise<ThreadSummary[]> => (await told<ThreadsOfBox>(`/threads?${new URLSearchParams({ box: 'all', ...(search ? { search } : {}) })}`)).threads;
export const readThread = (id: number): Promise<EmailSummary[]> => told(`/threads/${id}`);
export const readEmail = (id: number): Promise<EmailWithItsReply> => told(`/emails/${id}`);
export const readFile = async (email: number, index: number): Promise<Buffer> => Buffer.from(await (await ask('GET', `/emails/${email}/attachments/${index}`)).arrayBuffer());
export const proposeReply = async (email: number, text: string): Promise<void> => void (await ask('POST', `/emails/${email}/proposals`, { text }));
export const setValue = async (email: number, key: string, value: string | null): Promise<void> => void (await ask('PUT', `/emails/${email}/attributes/${encodeURIComponent(key)}`, { value }));
