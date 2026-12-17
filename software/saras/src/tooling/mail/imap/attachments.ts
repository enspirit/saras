// Files of an email of a mailbox reached by its servers: the message is fetched again and read,
// since nothing of a file is kept but its description.
import { simpleParser } from 'mailparser';
import type { Email } from '../../../domain/model/email.ts';
import type { AttachedFile, FileWanted, ImapCredentials } from '../../../domain/model/mailbox.ts';
import { picked } from '../picked.ts';
import { withFolder } from './connection.ts';

/** Null for each when the folder was rebuilt since (another UID validity) or the message is gone; null for one the message does not have. */
export const files = (cfg: ImapCredentials, { providerId, folder }: Pick<Email, 'providerId' | 'folder'>, wanted: FileWanted[]): Promise<(AttachedFile | null)[]> =>
  withFolder(cfg, folder, async (client, uidValidity) => {
    const [validity, uid] = providerId.split(':');
    const message = uid && validity === uidValidity ? await client.fetchOne(uid, { source: true }, { uid: true }) : null;
    const attached = message && message.source ? (await simpleParser(message.source)).attachments : [];
    return wanted.map((one) => {
      const file = picked(attached, (a) => a.contentId, one);
      return file ? { name: file.filename || '', type: file.contentType || 'application/octet-stream', content: file.content } : null;
    });
  });
