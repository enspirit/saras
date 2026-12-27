// ResetOrganization — an administrator has the organisation made as one that starts, with the members, the mailboxes and the
// mail it has (decision 0141): its own attributes, its sorting lines, its boards and its prompts go, the general prompt comes
// back, its threads are shown in the workflow an organisation starts with, and every conversation is to sort
// again, with no value, as when it was fetched. One transaction: an organisation is never left half reset. Behind the password and the name
// typed, as its deletion is; with neither, while it was just furnished.
import { WORKFLOW_KEYS } from '../../../shared/workflow.ts';
import { isAdministrator, namesTheOrganization } from '../access/computations/access.ts';
import { withGuessingBrake } from '../access/guessing-brake.ts';
import { verifyPassword } from '../../tooling/crypto.ts';
import { addFirstPrompt } from '../access/state/members.ts';
import { justFurnished, keepOfOrganization, noteFurnished } from '../access/state/settings.ts';
import { forgetAttributes } from '../attributes/state/attributes.ts';
import { forgetBoards } from '../boards/state/boards.ts';
import { startAgain } from '../emails/state/standing.ts';
import { operation } from '../operation.ts';
import { forgetPrompts } from '../prompts/state/prompts.ts';
import { Refusal, accepted } from '../refusal.ts';
import { forgetLines } from '../rules/state/sorting-lines.ts';
import type { Sql } from '../../tooling/db.ts';
import type { Actor } from '../world.ts';

/** What an organisation set up goes, and it has what one that starts has. */
async function asItStarted(db: Sql, { member, organization }: Actor): Promise<void> {
  await forgetLines(db, organization.id);
  await forgetBoards(db, organization.id);
  await forgetPrompts(db, organization.id);
  await forgetAttributes(db, organization.id);
  await addFirstPrompt(db, organization.id, member.id, member.language);
  await keepOfOrganization(db, organization.id, 'workflow', WORKFLOW_KEYS[0]);
  await keepOfOrganization(db, organization.id, 'boardKeys', false);
  await startAgain(db, organization.id);
  await noteFurnished(db, organization.id, false);
}

/** Who gives neither a password nor a name is asked neither, while the organisation was just furnished: there is little to lose yet (decision 0143). */
const unasked = async (db: Sql, actor: Actor, given: { password?: unknown; name?: unknown }): Promise<boolean> =>
  given.password === undefined && given.name === undefined && justFurnished(db, actor.organization.id);

/** The ceremony of a deletion: the password, and the name typed. */
function confirmed(actor: Actor, given: { password?: unknown; name?: unknown }): void {
  if (!verifyPassword(String(given.password || ''), actor.member.password_hash)) throw new Refusal('unauthenticated', 'auth.wrongPassword');
  accepted(namesTheOrganization(given.name, actor.organization.name));
}

export const resetOrganization = operation({
  name: 'ResetOrganization',
  call: (world, origin: string, actor: Actor, given: { password?: unknown; name?: unknown }): Promise<void> =>
    withGuessingBrake(world, origin, async () => {
      accepted(isAdministrator(actor));
      if (!(await unasked(world.db, actor, given))) confirmed(actor, given);
      await asItStarted(world.db, actor);
    }),
});
