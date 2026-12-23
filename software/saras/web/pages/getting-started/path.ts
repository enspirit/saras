// Getting started is a path. Whoever administers the organisation first says what bothers them about email, and sees the
// board proposed for it. Everyone connects a mailbox and chooses its folder. An administrator then arrives on the board of
// every step, their conversations on it as the rules applied left them; an invited member, on a first email.

import { readThreads } from '../../api/threads.ts';
import { t } from '../../i18n.ts';
import { guard } from '../actions.ts';
import { boardHref } from '../board-addresses.ts';
import { FIRST_STEP } from '../../../shared/workflow.ts';
import { isAdmin } from '../../session.ts';
import { applied, forgetAnswers, keepStarted } from './answers.ts';
import { Steps } from '../../ui/molecules/steps.ts';

export type PathStep = 'bother' | 'proposal' | 'connect' | 'folder' | 'read';

const STEP_LABEL: Record<PathStep, string> = { bother: 'welcome.stepBother', proposal: 'welcome.stepProposal', connect: 'mailboxes.step1', folder: 'mailboxes.step2', read: 'mailboxes.step3' };
/** Where one goes back to a step from a later one: the question and the proposal, which are answered again; a mailbox connected stays so. */
const BACK: Partial<Record<PathStep, string>> = { bother: '#/welcome/bother', proposal: '#/welcome/proposal' };
const pathOf = (): PathStep[] => (isAdmin() ? ['bother', 'proposal', 'connect', 'folder'] : ['connect', 'folder', 'read']);

/** The path as shown at the top of each of its pages. */
export const PathSteps = (at: PathStep): HTMLOListElement => Steps(pathOf().map((step) => ({ label: t(STEP_LABEL[step]), href: BACK[step] })), pathOf().indexOf(at));

/** The end of the path for an invited member: the first conversation open in the board of the step a thread starts in, where what was fetched arrives; or that board, when nothing was. */
export const openFirstEmail = guard(async () => {
  const first = { step: FIRST_STEP };
  const { threads } = await readThreads(first.step);
  location.hash = threads[0] ? `${boardHref(first, '', threads[0].id)}?welcome` : boardHref(first);
});

/** Where the path ends, once the folder is chosen and fetched, and with it what this tab kept of the answers: who comes back to the proposal later is asked again, and what they then apply takes nothing away of what they set up since. Then: the board of every step, for an administrator; a first email, for an invited member. */
export function leavePath(): void {
  if (isAdmin() && applied()) keepStarted(true);
  forgetAnswers();
  if (isAdmin()) location.hash = boardHref({ step: 'all' });
  else void openFirstEmail();
}
