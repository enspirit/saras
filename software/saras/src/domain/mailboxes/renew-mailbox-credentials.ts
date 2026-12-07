// RenewMailboxCredentials — the one who manages a mailbox gives saras access to it again:
// after a password change, or when the access granted at the host was withdrawn or ran out.
//
//   DomPre   a mailbox of the organisation
//   DomPost  the same mailbox, with these credentials; its last error is forgotten
//   ReqPre   the member may use the mailbox, and manages it
//            the new credentials were just seen to work, for that very mailbox
//   ReqPost  the credentials are kept sealed
//            the folder watched, the emails kept and who owns the mailbox do not change
//            it is to be fetched anew: it has no last fetch
//   Then     FetchMailbox, by the software, of a mailbox that watches a folder: that it has no last fetch triggers it
//
// By password, here, for a mailbox reached by its servers. By sign-in at the host, for the
// others: that one starts and ends in connect-mailbox-by-host-sign-in.ts, which the member
// goes through the same way, and comes back here.
import type { Sql } from '../../tooling/db.ts';
import { errorMessage } from '../../tooling/errors.ts';
import { isRenewedByPassword, mayManage, notLetIn, withNewPassword } from '../computations/mailboxes.ts';
import { operation } from '../operation.ts';
import { accepted } from '../refusal.ts';
import { mailboxFor, renewCredentials } from '../state/mailboxes.ts';
import type { AccountRow, ImapCredentials, OAuthTokens } from '../model/mailbox.ts';
import type { Actor, Untransacted } from '../world.ts';

/** The mailbox, if the member may renew its access. */
export async function mailboxToRenew(db: Sql, actor: Actor, mailboxId: unknown): Promise<AccountRow> {
  const mailbox = await mailboxFor(db, actor, mailboxId);
  accepted(mayManage(actor, mailbox));
  return mailbox;
}

/** The common end of both ways: the mailbox has the new credentials, and once it has, is fetched again. */
export async function renewWith({ db, vault, fetching }: Pick<Untransacted, 'db' | 'vault' | 'fetching'>, mailbox: AccountRow, credentials: ImapCredentials | OAuthTokens): Promise<AccountRow> {
  const renewed = await db.transaction((tx) => renewCredentials(tx, mailbox.id, vault.seal(credentials), mailbox.display_name));
  fetching.atOnce(renewed);
  return renewed;
}

export const renewMailboxPassword = operation({
  name: 'RenewMailboxCredentials',
  transactionPolicy: 'within_call',
  call: async (world, actor: Actor, mailboxId: unknown, password: unknown): Promise<AccountRow> => {
    const mailbox = await world.db.transaction((tx) => mailboxToRenew(tx, actor, mailboxId));
    accepted(isRenewedByPassword(mailbox));
    const credentials = accepted(withNewPassword(world.vault.open<ImapCredentials>(mailbox.config_enc), password));
    try {
      await world.mail.imapProvider(mailbox, credentials).verify();
    } catch (e) {
      throw notLetIn(errorMessage(e));
    }
    return renewWith(world, mailbox, credentials);
  },
});
