// Joining an organisation with the account one has: what an invitation link opens for somebody
// whose address has an account here. They sign in if they are not, and choose no password.

import type { InvitationOpened, WhatVisitorsAreTold } from '../../shared/member.ts';
import { joinOrganization, signIn, signOut } from '../api/access.ts';
import { readMe } from '../api/settings.ts';
import { language, t } from '../i18n.ts';
import { start } from '../navigation.ts';
import { ActionButton, SubmitForm, notify } from './actions.ts';
import { continueSigningIn } from './second-factor.ts';
import { passwordField, showVisitorScreen } from './visitor-screen.ts';
import { session } from '../session.ts';
import { Button } from '../ui/atoms/button.ts';
import { Input } from '../ui/atoms/input.ts';
import { Notice } from '../ui/atoms/notice.ts';
import { Field } from '../ui/molecules/field.ts';
import { run } from '../operation.ts';

/** What the page is told: the link, what it is for, and how to show the page of the link again. */
interface Joining {
  token: string;
  invitation: InvitationOpened;
  again: () => void;
}

/** JoinOrganization, then the application starts in the organisation joined, the token gone from the address bar. */
async function join({ token, invitation }: Joining): Promise<void> {
  await run(joinOrganization, token);
  history.replaceState(null, '', '/#/');
  notify(t('invitation.joined', { organization: invitation.organization }));
  await start();
}

/** Not signed in: the password of the account, its address being the invitation's. */
function signInForm(joining: Joining): HTMLFormElement {
  const password = passwordField({ minLength: 1, autocomplete: 'current-password' });
  const submit = Button(t('invitation.signInToJoin'), { variant: 'primary', size: 'large', type: 'submit', block: true });
  return SubmitForm(submit, '…', async () => {
    const admitted = await run(signIn, { email: joining.invitation.email, password: password.input.value, organization: '', name: '', language: language() });
    await continueSigningIn(admitted, { next: () => join(joining), again: joining.again });
  },
    Field(t('auth.email'), Input({ type: 'email', value: joining.invitation.email, disabled: true, autocomplete: 'username' })),
    Field(t('auth.password'), password.field),
    submit,
  );
}

/** Signed in as somebody else: the invitation is not theirs to join, and they are shown the way out. */
const forAnother = ({ invitation, again }: Joining, signedInAs: string) => [
  Notice('warn', t('invitation.forAnother', { email: invitation.email, me: signedInAs })),
  ActionButton(t('nav.signOut'), '…', async () => {
    await run(signOut);
    again();
  }),
];

/** Signed in with the address the invitation is to: one button. */
const joinButton = (joining: Joining): HTMLButtonElement =>
  ActionButton(t('invitation.join', { organization: joining.invitation.organization }), '…', () => join(joining), { variant: 'primary', size: 'large', block: true });

/** The page of an invitation whose address has an account: sign in to join, join, or be told the invitation is somebody else's. */
export async function joiningPage(info: WhatVisitorsAreTold, joining: Joining): Promise<void> {
  const { organization, email } = joining.invitation;
  const who = await readMe().catch(() => null);
  const asked = !who ? signInForm(joining) : who.email === email ? joinButton(joining) : forAnother(joining, who.email);
  showVisitorScreen(info, { title: t('invitation.title'), intro: t('invitation.invitedWithAccount', { organization, product: session.brand.name, email }) }, asked);
}
