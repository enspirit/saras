// The tip of who just got started (decision 0143): at the foot of the menu, it says where the configuration is and offers to
// start over, which resets the organisation with a confirmation alone while it was just furnished. Closed, it says where the
// configuration stays, and does not come back.

import { resetOrganization } from '../api/settings.ts';
import { t } from '../i18n.ts';
import { run } from '../operation.ts';
import { boardsChanged, isAdmin, me, refreshAttributes, refreshMe } from '../session.ts';
import { Button, ButtonLink } from '../ui/atoms/button.ts';
import type { Child } from '../ui/dom.ts';
import { NavTip } from '../ui/molecules/nav-tip.ts';
import { confirmAction, messageOf, notify } from './actions.ts';
import { forgetAnswers, justStarted, keepStarted } from './getting-started/answers.ts';
import { showPage } from '../navigation.ts';

/** Getting started again: what was answered is forgotten with what the menu held of the organisation, and the question is asked. */
export async function askAgain(): Promise<void> {
  forgetAnswers();
  keepStarted(false);
  boardsChanged();
  await Promise.all([refreshMe(), refreshAttributes()]);
  location.hash = '#/welcome/bother';
}

/** ResetOrganization, asked nothing but a confirmation. */
async function startOver(): Promise<void> {
  if (!(await confirmAction(t('welcome.tipConfirm', { organization: me().organization.name }), t('welcome.startOver')))) return;
  await run(resetOrganization);
  await askAgain();
}

function close(): void {
  keepStarted(false);
  notify(t('welcome.tipClosed'));
  showPage();
}

/** The tip, for an administrator whose organisation just got started on this browser; nothing otherwise. */
export const justStartedTip = (configuration: string): Child =>
  isAdmin() && justStarted() && NavTip({ title: t('welcome.tipTitle'), text: t('welcome.tipText'), closeLabel: t('common.close'), onClose: close },
    ButtonLink(t('welcome.tipConfiguration'), { href: configuration, size: 'small', icon: 'settings' }),
    Button(t('welcome.startOver'), { size: 'small', icon: 'undo', onClick: () => void startOver().catch((e) => notify(messageOf(e), true)) }));
