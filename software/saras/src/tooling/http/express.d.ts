import type { Key } from '../../domain/model/key.ts';
import type { MembershipRow, UserRow } from '../../domain/model/member.ts';
import type { OrganizationRow } from '../../domain/model/organization.ts';

/** The signed-in user and their session, attached to the request by who asks it (requester.ts). */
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
      /** The key it is asked with, in place of a session: what is reachable is then its board alone. */
      key?: Key;
    }
  }
}
