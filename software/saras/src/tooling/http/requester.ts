// Who asks, and whether they may: one step for every route but those of visitors and of the software. A session or a key says who; what
// the route needs is then looked for among the permissions of who that is (domain/access/computations/permissions.ts, decision 0161).
import type { Request, RequestHandler } from 'express';
import { mayDo } from '../../domain/access/computations/permissions.ts';
import type { Permission } from '../../domain/access/computations/permissions.ts';
import { signedInBy } from '../../domain/access/state/sessions.ts';
import { keysAllowed, opens } from '../../domain/delegating/computations/board-keys.ts';
import { keyWith } from '../../domain/delegating/state/board-keys.ts';
import { Refusal, accepted } from '../../domain/refusal.ts';
import type { World } from '../../domain/world.ts';
import { actorOf } from './route.ts';
import { readCookie } from './session.ts';

type Reach = Pick<World, 'db'>;

/** By a key, in the header of the request: the member who made it asks through it, within what it opens. */
async function byKey({ db }: Reach, req: Request, secret: string): Promise<void> {
  const found = await keyWith(db, secret);
  accepted(opens(found?.state));
  const { member, membership, organization, key } = found!.actor;
  accepted(keysAllowed(organization));
  // A key is no session: what reads one is shut to it.
  Object.assign(req, { user: { ...member, sid: '', oauth_state: null }, membership, org: organization, key });
}

/** By a session, which the browser keeps in a cookie. */
async function bySession({ db }: Reach, req: Request): Promise<void> {
  const sid = readCookie(req, 'sid');
  const signedIn = sid ? await signedInBy(db, sid) : undefined;
  if (!signedIn) throw new Refusal('unauthenticated', 'auth.signedOut');
  Object.assign(req, { user: signedIn.member, membership: signedIn.membership, org: signedIn.organization });
}

/** Lets through who may do what the route needs, and says who they are. */
export const whoMay = (world: Reach, needed: Permission): RequestHandler => async (req, _res, next) => {
  const secret = /^Bearer (.+)$/.exec(String(req.headers.authorization ?? ''))?.[1];
  await (secret ? byKey(world, req, secret) : bySession(world, req));
  accepted(mayDo(actorOf(req), needed));
  next();
};
