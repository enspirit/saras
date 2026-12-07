// RequestPasswordReset — someone who lost their password asks for a link to choose a new one,
// sent to their address.
//
//   DomPre   (none)
//   DomPost  if the address is a member's: a link to choose a new password exists for them,
//            replacing any earlier one, and was sent to that address
//   ReqPre   this server was given a way to send mail (otherwise an administrator gives the link)
//   ReqPost  the answer is the same whether the address is a member's or not
//            the link is good once, for an hour; only its hash is kept
//            asking again within two minutes sends nothing more
import { randomToken } from '../../tooling/crypto.ts';
import type { Sql } from '../../tooling/db.ts';
import { errorMessage } from '../../tooling/errors.ts';
import { log } from '../../tooling/log.ts';
import { addressGiven } from '../computations/given.ts';
import { resetLetter, resetLink } from '../computations/password-reset.ts';
import type { UserRow } from '../model/member.ts';
import { operation } from '../operation.ts';
import { Refusal } from '../refusal.ts';
import { memberByAddress } from '../state/members.ts';
import { askedRecently, keepPasswordReset, RESET_MINUTES } from '../state/password-resets.ts';

/** DomPost, but for the letter: the link is made for the member this address is of, unless one just was. What the letter needs, or nothing. */
async function linkFor(db: Sql, address: string): Promise<{ member: UserRow; token: string } | null> {
  const member = await memberByAddress(db, address);
  if (!member || (await askedRecently(db, member.id))) return null;
  const token = randomToken();
  await keepPasswordReset(db, member.id, token);
  return { member, token };
}

export const requestPasswordReset = operation({
  name: 'RequestPasswordReset',
  transactionPolicy: 'within_call',
  call: async ({ db, postman, config }, address: unknown): Promise<void> => {
    if (!postman.configured) throw new Refusal('invalid', 'auth.resetNotByEmail');
    const made = await db.transaction((tx) => linkFor(tx, addressGiven(address)));
    if (!made) return;
    // The link is kept before the letter leaves. A letter that cannot be sent is the server's trouble, not something to tell a visitor.
    const letter = resetLetter(made.member.email, made.member.language, resetLink(config.baseUrl, made.token), RESET_MINUTES);
    await postman.send(letter).catch((e) => log.error('password reset letter not sent', { error: errorMessage(e) }));
  },
});
