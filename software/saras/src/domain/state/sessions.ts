// State: who is signed in from which browser, and the wrong guesses of those who are not.
import { randomToken } from '../../tooling/crypto.ts';
import type { Db } from '../../tooling/db.ts';
import type { MembershipRow, UserRow } from '../model/member.ts';
import { LOCK_OUT_MS, opensNewWindow } from '../computations/access.ts';
import type { Attempts } from '../computations/access.ts';

export const SESSION_DAYS = 30;

/** A session just opened: what the browser must keep, and for how long. */
export interface Session {
  id: string;
  days: number;
}

/** The organisation a session without one acts in: the person's only one, which is what a server of the version before opened it for. */
const ONLY_ORGANISATION = `(SELECT min(m.org_id) FROM memberships m WHERE m.user_id = `;

/** Opens a session for a person, acting in the organisation they are a member of. */
export async function openSession(db: Db, memberId: number): Promise<Session> {
  const id = randomToken();
  await db.run(`INSERT INTO sessions (id, user_id, org_id, expires_at) VALUES ($1, $2, ${ONLY_ORGANISATION}$2), now() + make_interval(days => $3))`, [id, memberId, SESSION_DAYS]);
  return { id, days: SESSION_DAYS };
}

export const closeSession = (db: Db, id: string): Promise<number> => db.run('DELETE FROM sessions WHERE id = $1', [id]);

/** Closes every session of a member but this one. */
export const closeOtherSessions = (db: Db, memberId: number, keptId: string): Promise<number> => db.run('DELETE FROM sessions WHERE user_id = $1 AND id <> $2', [memberId, keptId]);

/** A person as their session shows them: with the session's own number, and the OAuth round trip in progress. */
export type SessionMember = UserRow & { sid: string; oauth_state: string | null };

/** Who a live session is: the person, and their membership of the organisation it acts in. */
export interface SignedIn {
  member: SessionMember;
  membership: MembershipRow;
}

type SignedInRow = SessionMember & { acts_in: number; acts_as: MembershipRow['role']; member_since: Date };

const SIGNED_IN = `SELECT u.*, s.id AS sid, s.oauth_state, m.org_id AS acts_in, m.role AS acts_as, m.created_at AS member_since
  FROM sessions s JOIN users u ON u.id = s.user_id
  JOIN memberships m ON m.user_id = u.id AND m.org_id = COALESCE(s.org_id, ${ONLY_ORGANISATION}u.id))
  WHERE s.id = $1 AND s.expires_at > now()`;

/** Who a live session is. Nobody, once the person is no longer a member of the organisation it acts in. */
export async function signedInBy(db: Db, id: string): Promise<SignedIn | undefined> {
  const found = await db.one<SignedInRow>(SIGNED_IN, [id]);
  if (!found) return undefined;
  const { acts_in, acts_as, member_since, ...member } = found;
  return { member, membership: { user_id: member.id, org_id: acts_in, role: acts_as, created_at: member_since } };
}

/** Closes every session of a member. */
export const closeSessionsOf = (db: Db, memberId: number): Promise<number> => db.run('DELETE FROM sessions WHERE user_id = $1', [memberId]);

export const forgetExpiredSessions = (db: Db): Promise<number> => db.run(`DELETE FROM sessions WHERE expires_at <= now()`);

/** Counts a wrong guess from this origin: in a new window of fifteen minutes, or in the one in progress. */
export function countWrongGuess(attempts: Map<string, Attempts>, origin: string, seen: Attempts | undefined, now: number): void {
  if (opensNewWindow(seen, now)) attempts.set(origin, { count: 1, reset: now + LOCK_OUT_MS });
  else seen!.count += 1;
}

/** A sign-in under way at a mail host, remembered with the session that started it. */
export const rememberHostSignIn = async (db: Db, sessionId: string, remembered: string): Promise<void> =>
  void (await db.run('UPDATE sessions SET oauth_state = $1 WHERE id = $2', [remembered, sessionId]));
export const forgetHostSignIn = async (db: Db, sessionId: string): Promise<void> => void (await db.run('UPDATE sessions SET oauth_state = NULL WHERE id = $1', [sessionId]));
