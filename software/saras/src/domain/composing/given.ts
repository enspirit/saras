// A new email as it is given, brought to what is written of it: its text reduced to what an email
// may contain, the mailbox it leaves from, which the member must be able to use, and the step its thread begins
// in, the first of the workflow unless another is said (decision 0072), and the values it begins with, those the
// organisation's attributes have (decision 0075).
import { FIRST_STEP, isStep } from '../../../shared/workflow.ts';
import { attributesOf } from '../attributes/state/attributes.ts';
import type { FilesHolder } from '../model/file-to-send.ts';
import type { NewEmailGiven } from '../model/new-email.ts';
import { mailboxFor } from '../mailboxes/state/mailboxes.ts';
import { writtenSoFar } from '../replying/proposal.ts';
import type { Sql } from '../../tooling/db.ts';
import type { Actor } from '../world.ts';
import { valuesToBeginWith } from './computations/composing.ts';
import type { Written } from './state/new-emails.ts';

/** What is written, from the mailbox named: refused as not found when the member may not use it. */
export async function writtenBy(db: Sql, actor: Actor, given: NewEmailGiven): Promise<Written> {
  const mailbox = await mailboxFor(db, actor, given.mailboxId);
  const { subject, to, cc, bcc } = given;
  const attributes = valuesToBeginWith(given.attributes, await attributesOf(db, actor.organization));
  return { mailboxId: mailbox.id, subject, html: writtenSoFar(given.html), to, cc, bcc, step: isStep(given.step) ? given.step : FIRST_STEP, attributes };
}

/** What holds the files of the new email a member writes: the member, in the organisation they act in. */
export const filesOf = ({ member, organization }: Actor): FilesHolder => ({ organization: organization.id, member: member.id });
