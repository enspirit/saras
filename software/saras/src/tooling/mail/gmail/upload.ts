// A message handed to Gmail in bytes, at its upload address, as its documentation says a message with files is sent
// (https://developers.google.com/workspace/gmail/api/guides/uploads): what Gmail is told of the message, then the message as it
// is written (RFC 822), in one body of two parts. That address takes 35 MB; the other one takes the message as text in JSON,
// which is for a message without files.
import { randomUUID } from 'node:crypto';

export const UPLOAD = 'https://gmail.googleapis.com/upload/gmail/v1/users/me/messages/send?uploadType=multipart';

/** Pure, the boundary given. The body of an upload, and the type that says where its parts end. */
export function related(told: Record<string, unknown>, raw: Buffer, boundary = `saras-${randomUUID()}`): { type: string; body: Buffer } {
  const head = `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(told)}\r\n--${boundary}\r\nContent-Type: message/rfc822\r\n\r\n`;
  return { type: `multipart/related; boundary=${boundary}`, body: Buffer.concat([Buffer.from(head), raw, Buffer.from(`\r\n--${boundary}--`)]) };
}
