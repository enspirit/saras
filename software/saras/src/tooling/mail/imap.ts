// Generic mailbox: IMAP to read, SMTP to send.
import type { ImapCredentials, MailProvider, Sender } from '../../domain/model/mailbox.ts';
import { files } from './imap/attachments.ts';
import { smtpVerified, withFolder } from './imap/connection.ts';
import { listFolders } from './imap/folders.ts';
import { change, mark } from './imap/change.ts';
import { reading } from './imap/reader.ts';
import { begin, send } from './imap/replies.ts';

/** Both servers let us in. */
async function verify(cfg: ImapCredentials): Promise<void> {
  await withFolder(cfg, 'INBOX', async () => {});
  await smtpVerified(cfg);
}

export const createImapProvider = (account: Sender, cfg: ImapCredentials): MailProvider => ({
  verify: () => verify(cfg),
  listFolders: () => listFolders(cfg),
  reading: (fn) => reading(cfg, fn),
  send: (reply) => send(account, cfg, reply),
  begin: (email) => begin(account, cfg, email),
  files: (email, wanted) => files(cfg, email, wanted),
  change: (moves) => change(cfg, moves),
  mark: (marking) => mark(cfg, marking),
});
