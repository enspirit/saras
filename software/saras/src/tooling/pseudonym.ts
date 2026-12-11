// The pseudonym of a folder, for the logs (decision 0062): a keyed hash of the folder's name, scoped to its
// mailbox. It is the same for the same folder while the server keeps its secret, so a reviewer tells two
// folders apart, and it names no folder to anyone who does not hold the secret. Without a key (a test that
// sets none), a process key is drawn at random: a pseudonym is then not kept across restarts, and nothing leaks.
import { createHmac, randomBytes } from 'node:crypto';

let key: Buffer = randomBytes(32);

/** Keys the pseudonyms with the server's secret, at its start: the same pseudonym on every server and at every start. */
export function keyPseudonyms(secret: string): void {
  key = Buffer.from(secret, 'utf8');
}

/** The pseudonym of a folder of a mailbox: `f-` and eight hexadecimal digits. */
export function folderPseudonym(mailboxId: number, folder: string): string {
  return `f-${createHmac('sha256', key).update(`folder\n${mailboxId}\n${folder}`).digest('hex').slice(0, 8)}`;
}
