// ListEmails — observation: the 200 most recent emails of a box (or of every box) a member may
// see, as searched, with how many each box holds.
import type { EmailsOfBox } from '../../../shared/email.ts';
import { countsPerBox } from '../computations/boxes.ts';
import { viewGiven } from '../computations/selection.ts';
import { operation } from '../operation.ts';
import { countsPerStatus, emailsOfView } from '../state/email-summaries.ts';
import type { Actor } from '../world.ts';

export const listEmails = operation({
  name: 'ListEmails',
  call: async ({ db }, actor: Actor, box: unknown, search: unknown): Promise<EmailsOfBox> => ({
    emails: await emailsOfView(db, actor, viewGiven({ box, search })),
    counts: countsPerBox(await countsPerStatus(db, actor)),
  }),
});
