// GiveSecondFactor — someone whose password was accepted gives the code of their authenticator
// app, and is signed in. The first time, that code also makes the proposed secret theirs.
//
//   DomPre   a sign-in in progress for a member
//   DomPost  a session is open for the member; the sign-in in progress is over
//            the first time: the member has a second factor, and recovery codes
//   ReqPre   the origin is not locked out
//            the sign-in in progress has not run out (ten minutes)
//            the code is the one of the moment for the member's secret, and was not used before
//            — or it is one of their recovery codes, which is then spent
//   ReqPost  a wrong code counts as a wrong guess
//            the recovery codes are told once; only their keyed hashes are kept (HMAC with APP_SECRET):
//            the codes given before that were kept as plain hashes, and stay matched until spent
//            the member's row is locked for the whole of it: two requests at once cannot both
//            spend a code, nor a recovery code, nor both set the second factor up
import { randomBytes } from 'node:crypto';
import type { Vault } from '../../tooling/crypto.ts';
import { tokenHash } from '../../tooling/crypto.ts';
import type { Sql } from '../../tooling/db.ts';
import type { UserRow } from '../model/member.ts';
import { codeGiven, stepMatching, withoutRecoveryCode } from '../computations/second-factor.ts';
import { operation } from '../operation.ts';
import { Refusal } from '../refusal.ts';
import { endSignIn, keepRecoveryCodes, keepSecondFactor, lockedMember, memberSigningIn, recordStepUsed } from '../state/second-factor.ts';
import type { MemberSigningIn } from '../state/second-factor.ts';
import { openSession } from '../state/sessions.ts';
import type { Session } from '../state/sessions.ts';
import { withGuessingBrake } from './guessing-brake.ts';
import type { Transacted } from '../world.ts';

const wrongCode = (): Refusal => new Refusal('unauthenticated', 'auth.wrongCode');

/** Eight codes, each good once, to get in when the authenticator app is out of reach. */
const newRecoveryCodes = (): string[] => Array.from({ length: 8 }, () => randomBytes(5).toString('hex').replace(/^(.{5})/, '$1-'));

/** The first code makes the proposed secret the member's. */
async function setUp(db: Sql, vault: Vault, member: MemberSigningIn, code: string): Promise<string[]> {
  const step = stepMatching(vault.open<string>(member.proposed_secret_enc ?? ''), code, Date.now(), 0);
  if (step === null) throw wrongCode();
  const recoveryCodes = newRecoveryCodes();
  await keepSecondFactor(db, member.id, member.proposed_secret_enc!, recoveryCodes.map((recovery) => vault.mac(codeGiven(recovery))), step);
  return recoveryCodes;
}

/** A code of the moment, good once; else a recovery code, spent by this use. */
async function verify(db: Sql, vault: Vault, member: UserRow, code: string): Promise<void> {
  const step = stepMatching(vault.open<string>(member.totp_secret_enc!), code, Date.now(), member.totp_last_step);
  if (step !== null) return recordStepUsed(db, member.id, step);
  // Codes given before this version are kept as plain hashes until they are spent: both are matched.
  const hashes: string[] = JSON.parse(member.recovery_codes_json);
  const left = withoutRecoveryCode(hashes, vault.mac(code)) ?? withoutRecoveryCode(hashes, tokenHash(code));
  if (!left) throw wrongCode();
  await keepRecoveryCodes(db, member.id, left);
}

export interface SecondFactorGiven {
  session: Session;
  recoveryCodes?: string[];
}

/** The whole of it, on the member as they are once their row is locked: until the transaction the operation runs in ends. */
async function giveIt({ db, vault }: Transacted, signInId: string, code: string): Promise<SecondFactorGiven> {
  const signingIn = await memberSigningIn(db, signInId);
  if (!signingIn) throw new Refusal('gone', 'auth.signInExpired');
  const member = await lockedMember(db, signingIn.id);
  // Read again once locked: a request that waited on the same sign-in finds it ended, whatever the order of the two.
  if (!member || !(await memberSigningIn(db, signInId))) throw new Refusal('gone', 'auth.signInExpired');
  let recoveryCodes: string[] | undefined;
  if (member.totp_secret_enc) await verify(db, vault, member, codeGiven(code));
  else recoveryCodes = await setUp(db, vault, { ...member, proposed_secret_enc: signingIn.proposed_secret_enc }, codeGiven(code));
  await endSignIn(db, signInId);
  return { session: await openSession(db, member.id), recoveryCodes };
}

export const giveSecondFactor = operation({
  name: 'GiveSecondFactor',
  call: (world, origin: string, signInId: string | null, code: unknown): Promise<SecondFactorGiven> =>
    withGuessingBrake(world, origin, async () => {
      if (!signInId) throw new Refusal('gone', 'auth.signInExpired');
      return giveIt(world, signInId, String(code ?? ''));
    }),
});
