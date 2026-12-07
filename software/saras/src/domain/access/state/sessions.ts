// State: who is signed in from which browser, and the wrong guesses of those who are not.
//
// The cookie of a browser carries a token; the table keeps only its hash, and a session's own
// number, which is not the token. A read of the table signs nobody in (migration 0014).
import { randomToken, tokenHash } from '../../../tooling/crypto.ts';
import type { Sql } from '../../../tooling/db.ts';
import type { MembershipRow, UserRow } from '../../model/member.ts';
import { LOCK_OUT_MS, opensNewWindow } from '../../computations/access.ts';
import type { Attempts } from '../../computations/access.ts';

export const SESSION_DAYS = 30;

/** A session just opened: what the browser must keep (its token), and for how long. */
export interface Session {
  /** The token: the value of the browser's cookie. */
  id: string;
  days: number;
}

/** Of the organisations a person is a member of, the one they last chose to act in; the oldest until they choose. */
const WHERE_THEY_LAST_ACTED = `(SELECT m.org_id FROM memberships m WHERE m.user_id = $3 ORDER BY m.acted_at DESC NULLS LAST, m.created_at, m.org_id LIMIT 1)`;

/** Opens a session for a person, acting in the organisation they last chose, the oldest of theirs until they choose. */
export async function openSession(db: Sql, memberId: number): Promise<Session> {
  const token = randomToken();
  await db.run(`INSERT INTO sessions (id, token_hash, user_id, org_id, expires_at) VALUES ($1, $2, $3, ${WHERE_THEY_LAST_ACTED}, now() + make_interval(days => $4))`, [randomToken(), tokenHash(token), memberId, SESSION_DAYS]);
  return { id: token, days: SESSION_DAYS };
}

export const closeSession = (db: Sql, id: string): Promise<number> => db.run('DELETE FROM sessions WHERE id = $1', [id]);

/** Closes every session of a member but this one. */
export const closeOtherSessions = (db: Sql, memberId: number, keptId: string): Promise<number> => db.run('DELETE FROM sessions WHERE user_id = $1 AND id <> $2', [memberId, keptId]);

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
  JOIN memberships m ON m.user_id = u.id AND m.org_id = s.org_id
  WHERE s.token_hash = $1 AND s.expires_at > now()`;

/** Who a live session is, from the token its browser holds. Nobody, once the person is no longer a member of the organisation it acts in. */
export async function signedInBy(db: Sql, token: string): Promise<SignedIn | undefined> {
  const found = await db.one<SignedInRow>(SIGNED_IN, [tokenHash(token)]);
  if (!found) return undefined;
  const { acts_in, acts_as, member_since, ...member } = found;
  return { member, membership: { user_id: member.id, org_id: acts_in, role: acts_as, created_at: member_since } };
}

/**
 * Has a session act in another organisation of its person, who is a member of it: where they
 * next sign in, it is there. A sign-in under way at a mail host is forgotten, since the
 * mailbox would be connected in the other organisation.
 */
export async function actIn(db: Sql, sessionId: string, memberId: number, organizationId: number): Promise<void> {
  await db.run('UPDATE sessions SET org_id = $2, oauth_state = NULL WHERE id = $1 AND user_id = $3', [sessionId, organizationId, memberId]);
  await db.run('UPDATE memberships SET acted_at = now() WHERE user_id = $1 AND org_id = $2', [memberId, organizationId]);
}

/** Closes every session of a member. */
export const closeSessionsOf = (db: Sql, memberId: number): Promise<number> => db.run('DELETE FROM sessions WHERE user_id = $1', [memberId]);

export const forgetExpiredSessions = (db: Sql): Promise<number> => db.run(`DELETE FROM sessions WHERE expires_at <= now()`);

/** Counts a wrong guess from this origin: in a new window of fifteen minutes, or in the one in progress. */
export function countWrongGuess(attempts: Map<string, Attempts>, origin: string, seen: Attempts | undefined, now: number): void {
  if (opensNewWindow(seen, now)) attempts.set(origin, { count: 1, reset: now + LOCK_OUT_MS });
  else seen!.count += 1;
}

/** A sign-in under way at a mail host, remembered with the session that started it. */
export const rememberHostSignIn = async (db: Sql, sessionId: string, remembered: string): Promise<void> =>
  void (await db.run('UPDATE sessions SET oauth_state = $1 WHERE id = $2', [remembered, sessionId]));
export const forgetHostSignIn = async (db: Sql, sessionId: string): Promise<void> => void (await db.run('UPDATE sessions SET oauth_state = NULL WHERE id = $1', [sessionId]));
