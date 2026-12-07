// SignOut — a member ends their session.
//
//   DomPre   a session
//   DomPost  the session is gone
import { operation } from '../operation.ts';
import { closeSession } from '../state/sessions.ts';

export const signOut = operation({
  name: 'SignOut',
  call: async ({ db }, sessionId: string): Promise<void> => void (await closeSession(db, sessionId)),
});
