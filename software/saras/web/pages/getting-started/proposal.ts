// The second step of getting started, for who administers the organisation: the board proposed for what bothers them
// (shared/furnishing.ts), which they change before it is applied. Going back asks the question again. Who has a mailbox
// already, and set up again from the configuration, has the rules applied now and arrives on the board.

import { readMailboxes } from '../../api/mailboxes.ts';
import { applyRule } from '../../api/rules.ts';
import { applyFurnishing, resetOrganization } from '../../api/settings.ts';
import { t } from '../../i18n.ts';
import { run } from '../../operation.ts';
import { boardsChanged, refreshMe } from '../../session.ts';
import { furnishingFor } from '../../../shared/furnishing.ts';
import { ActionButton, guard } from '../actions.ts';
import { answers, applied, forgetApplied, keepApplied } from './answers.ts';
import { leavePath } from './path.ts';
import { plain } from './plain.ts';
import { ProposedBoard } from './proposed-board.ts';
import type { Applied } from './proposed-board.ts';
import { ButtonLink } from '../../ui/atoms/button.ts';
import { Actions } from '../../ui/molecules/form.ts';

/**
 * ApplyFurnishing, then on to connecting a mailbox: who is signed in is read again, which says the workflow. With a mailbox that
 * watches a folder, the path ends here. Who applied already in this tab, and came back to change the proposal, has the organisation
 * reset first, which asks nothing of who was just furnished (decision 0143): what is applied replaces what was, and is not added to it.
 * That it was applied is forgotten before the reset is asked: whatever fails then, trying again asks no second reset.
 */
async function replacing(): Promise<void> {
  if (!applied()) return;
  forgetApplied();
  await run(resetOrganization);
}

async function apply(furnishing: Applied): Promise<void> {
  await replacing();
  await run(applyFurnishing, furnishing);
  boardsChanged();
  await refreshMe();
  keepApplied();
  if (!(await readMailboxes()).some((mailbox) => mailbox.folder)) return void (location.hash = '#/mailboxes');
  await run(applyRule, 'sorting');
  await run(applyRule, 'welcome');
  leavePath();
}

/** What is proposed for the answers, to change and to apply; the question first, when it was not answered in this tab. */
export const proposalPage = guard(async () => {
  const given = answers();
  if (!given) return void (location.hash = '#/welcome/bother');
  const board = ProposedBoard(furnishingFor(given));
  plain('proposal', { title: t('welcome.proposalTitle'), intro: t('welcome.proposalIntro'), wide: true },
    board.element,
    Actions(ButtonLink(t('welcome.proposalBack'), { href: '#/welcome/bother' }), ActionButton(t('welcome.botherNext'), t('welcome.proposalApplying'), () => apply(board.chosen()), { variant: 'primary' })),
  );
});
