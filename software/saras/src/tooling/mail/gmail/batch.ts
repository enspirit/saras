// Several calls to the Gmail API in one request: a batch, which Google counts as its calls and
// answers in parts (decision 0061). Pure but for `batched`, which sends it.
import { failure } from '../../errors.ts';
import type { Fetch } from '../../fetch.ts';
import { saysStop, waitUntil } from '../wait.ts';

const BATCH = 'https://gmail.googleapis.com/batch/gmail/v1';
const BOUNDARY = 'batch_saras';

/** The body of a batch: each path as a GET of its own. */
export const batchOf = (paths: string[]): string =>
  `${paths.map((path, i) => `--${BOUNDARY}\r\nContent-Type: application/http\r\nContent-ID: <call-${i}>\r\n\r\nGET ${path}\r\n\r\n`).join('')}--${BOUNDARY}--\r\n`;

/** One answer of a batch: its status, its Retry-After when it has one, and what it holds. */
export interface Part {
  status: number;
  retryAfter: string | null;
  body: string;
}

/** A part as Google writes it: the headers of the part, then an HTTP answer of its own, with its status line, its headers and its body. */
function partOf(text: string): Part | null {
  const answer = /HTTP\/[\d.]+ (\d{3})[^\r\n]*\r?\n([\s\S]*)$/.exec(text);
  if (!answer) return null;
  const [headers = '', ...body] = answer[2]!.split(/\r?\n\r?\n/);
  return { status: Number(answer[1]), retryAfter: /^retry-after:\s*(.+)$/im.exec(headers)?.[1]?.trim() ?? null, body: body.join('\n\n').trim() };
}

/** The answers of a batch, from its body and the boundary its Content-Type names. */
export function partsOf(contentType: string, body: string): Part[] {
  const boundary = /boundary="?([^";]+)"?/i.exec(contentType)?.[1];
  if (!boundary) return [];
  return body.split(`--${boundary}`).map(partOf).filter((part): part is Part => part !== null);
}

/** What a batch gave: the answers that are one, and until when the host is not to be asked when one of them, or the batch, said stop. */
export interface Batched<T> {
  got: T[];
  wait: Date | null;
  /** How many calls failed without the host saying stop: not those of what is gone (404). */
  missed: number;
}

const gotIn = <T>(parts: Part[]): Batched<T> => {
  const stopped = parts.find((part) => saysStop(part.status, part.body));
  const missed = parts.filter((part) => part.status !== 200 && part.status !== 404 && !saysStop(part.status, part.body)).length;
  return { got: parts.filter((part) => part.status === 200).map((part) => JSON.parse(part.body) as T), wait: stopped ? waitUntil(stopped.retryAfter) : null, missed };
};

/** Sends the calls as one batch. A host that says stop, of the batch or of some of its calls, is told and not thrown: what it gave is kept. */
export async function batched<T>(access: { getAccessToken: () => Promise<string>; fetchImpl?: Fetch }, paths: string[]): Promise<Batched<T>> {
  const headers = { authorization: `Bearer ${await access.getAccessToken()}`, 'content-type': `multipart/mixed; boundary=${BOUNDARY}` };
  const res = await (access.fetchImpl ?? fetch)(BATCH, { method: 'POST', headers, body: batchOf(paths) });
  const body = await res.text();
  if (saysStop(res.status, body)) return { got: [], wait: waitUntil(res.headers.get('retry-after')), missed: 0 };
  if (!res.ok) throw failure(`Gmail API ${res.status} on a batch`, { status: res.status });
  return gotIn<T>(partsOf(res.headers.get('content-type') ?? '', body));
}
