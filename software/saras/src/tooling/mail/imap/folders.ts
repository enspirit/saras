// The folders of a mailbox reached by its servers.
import type { ImapCredentials, MailFolder } from '../../../domain/model/mailbox.ts';
import { withMailbox } from './connection.ts';

/** The inbox first, then the others by name. */
const rank = (path: string): number => (path.toUpperCase() === 'INBOX' ? 0 : 1);

export const listFolders = (cfg: ImapCredentials): Promise<MailFolder[]> =>
  withMailbox(cfg, async (client) => {
    const boxes = (await client.list()).filter((box) => !box.flags.has('\\Noselect'));
    return boxes
      .map((box) => ({ id: box.path, name: rank(box.path) === 0 ? 'Inbox' : box.path }))
      .sort((a, b) => rank(a.id) - rank(b.id) || a.name.localeCompare(b.name));
  });
