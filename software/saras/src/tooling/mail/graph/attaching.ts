// The files of a message, attached to a draft of the mailbox before it is sent, as Microsoft Graph documents it
// (https://learn.microsoft.com/graph/outlook-large-attachments): a file under 3 MB is given whole, in one request; a larger one,
// up to 150 MB, is uploaded in pieces to an address Graph gives for it, which carries its own access and takes no other.
import type { OutgoingFile } from '../../../domain/model/file-to-send.ts';
import { failure } from '../../errors.ts';
import type { Fetch } from '../../fetch.ts';
import { HostSaysWait, waitUntil } from '../wait.ts';

type Api = <T>(path: string, init?: RequestInit) => Promise<T>;

/** From this size on, Graph takes a file by an upload session only, and refuses a session for a smaller one. */
export const WHOLE_UNDER = 3 * 1024 * 1024;

/** The bytes of one request of an upload: Graph asks for 4 MB at most. */
export const PIECE = 10 * 320 * 1024;

/** Pure. The ranges a file of `size` bytes is uploaded in, in order: where each begins, and where it ends, included. */
export function pieces(size: number, piece = PIECE): { from: number; to: number }[] {
  return Array.from({ length: Math.ceil(size / piece) }, (_, i) => ({ from: i * piece, to: Math.min(size, (i + 1) * piece) - 1 }));
}

const whole = (api: Api, draftId: string, { name, type, content }: OutgoingFile): Promise<unknown> =>
  api(`/me/messages/${draftId}/attachments`, { method: 'POST', body: JSON.stringify({ '@odata.type': '#microsoft.graph.fileAttachment', name, contentType: type, contentBytes: content.toString('base64') }) });

/** One piece, put at the address of the session: without our access, which that address must not be given. */
async function put(fetchImpl: Fetch, address: string, content: Buffer, { from, to }: { from: number; to: number }): Promise<void> {
  const headers = { 'content-type': 'application/octet-stream', 'content-length': String(to - from + 1), 'content-range': `bytes ${from}-${to}/${content.length}` };
  const res = await fetchImpl(address, { method: 'PUT', headers, body: new Uint8Array(content.subarray(from, to + 1)) });
  if (res.status === 429) throw new HostSaysWait(waitUntil(res.headers.get('retry-after')));
  if (!res.ok) throw failure(`Microsoft Graph ${res.status} on the upload of a file`, { status: res.status });
}

/** A file of 3 MB or more: a session is opened for it on the draft, then its bytes are put there in order. */
async function inPieces(api: Api, fetchImpl: Fetch, draftId: string, { name, type, content }: OutgoingFile): Promise<void> {
  const item = { AttachmentItem: { attachmentType: 'file', name, size: content.length, contentType: type } };
  const session = await api<{ uploadUrl?: string }>(`/me/messages/${draftId}/attachments/createUploadSession`, { method: 'POST', body: JSON.stringify(item) });
  // The bytes of a file go to no address that is not kept secret on the way.
  if (!session?.uploadUrl?.startsWith('https://')) throw failure('Microsoft Graph gave no address to upload a file to', { status: 502 });
  for (const range of pieces(content.length)) await put(fetchImpl, session.uploadUrl, content, range);
}

/** Attaches the files to a draft of the mailbox, one after the other. */
export async function attach(api: Api, fetchImpl: Fetch, draftId: string, files: OutgoingFile[]): Promise<void> {
  for (const file of files) await (file.content.length < WHOLE_UNDER ? whole(api, draftId, file) : inPieces(api, fetchImpl, draftId, file));
}
