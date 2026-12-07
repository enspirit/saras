// TellVisitors — observation: what anyone may know before signing in. Signing up creates an
// organisation; whether strangers may do so is the operator's choice, and an empty installation
// always accepts its first account. How long content is kept is public: the sign-in screen says so.
import type { WhatVisitorsAreTold } from '../../../shared/member.ts';
import { signUpIsOpen } from '../computations/access.ts';
import { operation } from '../operation.ts';
import { installationIsEmpty } from '../state/members.ts';

/** Whether a link to a new password is sent by mail is the server's own outgoing mail's to say: within_call, for that alone. */
export const tellVisitors = operation({
  name: 'TellVisitors',
  transactionPolicy: 'within_call',
  call: async ({ db, config, postman }): Promise<WhatVisitorsAreTold> => {
    const empty = await db.transaction(installationIsEmpty);
    return { allowSignup: signUpIsOpen(config.allowSignup, empty), passwordResetByEmail: postman.configured, firstAccount: empty, retentionDays: config.retentionDays };
  },
});
