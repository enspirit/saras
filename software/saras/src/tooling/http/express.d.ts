import type { Delegate } from '../../domain/delegating/state/board-keys.ts';
import type { MembershipRow, UserRow } from '../../domain/model/member.ts';
import type { OrganizationRow } from '../../domain/model/organization.ts';

/** The signed-in user and their session, attached to the request by the `auth` middleware. */
export interface SessionUser extends UserRow {
  sid: string;
  oauth_state: string | null;
}

declare global {
  namespace Express {
    interface Request {
      user: SessionUser;
      /** Their membership of the organisation their session acts in: their role there. */
      membership: MembershipRow;
      /** The organisation the session acts in: nothing outside it is reachable. */
      org: OrganizationRow;
      /** The AI agent who asks, by the key a member gave it: on the routes of agents only, which know no session. */
      delegate: Delegate;
    }
  }
}
