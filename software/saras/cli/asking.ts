// What the command-line tool asks the server, with the key to a board it was given. Plain Node.js: an agent runs it where it works.
import type { DelegatedBoard, DelegatedConversationRead, DelegatedConversations } from '../shared/board-key.ts';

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
  const answer = await fetch(`${origin}/api/agent${path}`, { method, headers, redirect: 'error', body: body === undefined ? undefined : JSON.stringify(body) }).catch(() => {
    throw new Said(`${origin} cannot be reached.`);
  });
  if (!answer.ok) throw await refusalOf(answer);
  return answer;
}

const told = async <T>(path: string): Promise<T> => (await ask('GET', path)).json() as Promise<T>;

export const readBoard = (): Promise<DelegatedBoard> => told('/board');
export const listConversations = (search: string, most?: string): Promise<DelegatedConversations> =>
  told(`/conversations?${new URLSearchParams({ ...(search ? { search } : {}), ...(most ? { most } : {}) })}`);
export const readConversation = (id: number, whole: boolean): Promise<DelegatedConversationRead> => told(`/conversations/${id}${whole ? '?whole=true' : ''}`);
export const readFile = async (email: number, index: number): Promise<Buffer> => Buffer.from(await (await ask('GET', `/emails/${email}/files/${index}`)).arrayBuffer());
export const proposeReply = async (id: number, text: string): Promise<void> => void (await ask('POST', `/conversations/${id}/reply`, { text }));
export const setValue = async (id: number, key: string, value: string | null): Promise<void> => void (await ask('PUT', `/conversations/${id}/values/${encodeURIComponent(key)}`, { value }));
