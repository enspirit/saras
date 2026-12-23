// The pages of getting started are plain: the brand, the path, one question and what answers it, and the way out. The
// application, with its menu, starts on the board the path ends on. A page of the configuration that is also a step of the
// path is plain on the path only. Beside the way out, an administrator may start over, past the question, and leave the
// path for the configuration, where everything proposed here is theirs to set by hand.

import { notice } from '../actions.ts';
import { PathSteps } from './path.ts';
import type { PathStep } from './path.ts';
import { showScreen } from '../screen.ts';
import { shell, signOutButton } from '../shell.ts';
import { isAdmin, session } from '../../session.ts';
import { t } from '../../i18n.ts';
import { forgetAnswers } from './answers.ts';
import { Button, ButtonLink } from '../../ui/atoms/button.ts';
import type { Child } from '../../ui/dom.ts';
import { PageHeader } from '../../ui/molecules/page-header.ts';
import type { PageHeaderOptions } from '../../ui/molecules/page-header.ts';
import { Page } from '../../ui/organisms/page.ts';
import { PlainPage } from '../../ui/organisms/plain-page.ts';

/** Where the configuration opens for who leaves the path: on a page that is no step of it. */
const CONFIGURATION = { admin: '#/attributes', member: '#/settings' };

/** Asks the question again, as of who arrives: what was answered in this tab is forgotten, not that it was applied; what was applied stays until the proposal is applied again, which replaces it (./proposal.ts). */
const startOver = (): void => (forgetAnswers('applied'), void (location.hash = '#/welcome/bother'));

/** What the line of the brand holds: starting over, past the question; the configuration; the way out. */
const tools = (step: PathStep): Child[] => [
  isAdmin() && step !== 'bother' && Button(t('welcome.startOver'), { variant: 'ghost', icon: 'undo', onClick: startOver }),
  ButtonLink(t('nav.configuration'), { href: CONFIGURATION[isAdmin() ? 'admin' : 'member'], variant: 'ghost', icon: 'settings' }),
  signOutButton({ variant: 'ghost', icon: 'log-out' }),
];

/** Shows a step of the path: what it asks, then what answers it. */
export const plain = (step: PathStep, { title, intro, wide }: PageHeaderOptions & { wide?: boolean }, ...children: Child[]): void =>
  showScreen(PlainPage({ brand: session.brand, tools: tools(step), steps: PathSteps(step), title, intro, wide, notice: notice.element }, ...children));

/** Shows a page that is a step of the path for who gets started, and a page of the application otherwise. */
export const pathPage = (step: PathStep | false, head: PageHeaderOptions, ...children: Child[]): void =>
  (step ? plain(step, head, ...children) : shell(Page(PageHeader(head), ...children)));
