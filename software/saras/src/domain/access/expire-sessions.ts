// ExpireSessions — the backend forgets the sessions whose time is up.
//
//   DomPre   sessions past their date
//   DomPost  they are gone
//   ReqTrig  every hour, and when the server starts
import { operation } from '../operation.ts';
import { forgetExpiredPasswordResets } from '../state/password-resets.ts';
import { forgetExpiredSignIns } from '../state/second-factor.ts';
import { forgetExpiredSessions } from '../state/sessions.ts';

/** With them go the sign-ins that waited too long for a second factor, and the links to a new password that ran out. */
export const expireSessions = operation({
  name: 'ExpireSessions',
  call: async ({ db }): Promise<void> => {
    await forgetExpiredSessions(db);
    await forgetExpiredSignIns(db);
    await forgetExpiredPasswordResets(db);
  },
});
