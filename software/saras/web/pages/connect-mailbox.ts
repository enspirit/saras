// Connecting a mailbox: whose it is, where it is hosted, then what that host asks for. With
// no mailbox yet, it is the first step of getting started.

import type { Profile } from '../../shared/member.ts';
import { hostSignInAddress } from '../api/mailboxes.ts';
import { t } from '../i18n.ts';
import { answers } from './getting-started/answers.ts';
import { pathPage } from './getting-started/plain.ts';
import { MailHostAdvice } from './mail-host-advice.ts';
import { MailboxByServersForm } from './mailbox-by-servers.ts';
import { isAdmin, me } from '../session.ts';
import { ButtonLink } from '../ui/atoms/button.ts';
import { Text } from '../ui/atoms/text.ts';
import type { Child } from '../ui/dom.ts';
import { Card } from '../ui/molecules/card.ts';
import { Choices } from '../ui/molecules/choices.ts';
import type { ChoicesHandle } from '../ui/molecules/choices.ts';
import { Block } from '../ui/molecules/field.ts';

/** Whose the mailbox will be: an administrator may connect one for the whole organisation. */
const whoseChoice = (onChange: () => void): ChoicesHandle =>
  Choices({ legend: t('mailboxes.whose'), name: 'whose', value: 'mine', options: [
    { value: 'mine', title: t('mailboxes.mine'), hint: t('mailboxes.mineHint') },
    { value: 'shared', title: t('mailboxes.sharedChoice'), hint: t('mailboxes.sharedHint', { organization: me().organization.name }) },
  ], onChange });

/** Getting started, whose the mailbox is was said already: the team's, for who answered for their team; their own otherwise. */
const sharedFirst = (): boolean => isAdmin() && answers()?.who === 'team';

/** The hosts in a word each, as who gets started is offered them. */
const SHORT = [['imap', 'mailboxes.hostOther'], ['google', 'mailboxes.hostGoogle'], ['microsoft', 'mailboxes.hostMicrosoft']] as const;

/** Where the mailbox is hosted. A host the server is not set up for cannot be chosen, and says why. */
function hostChoice(oauth: Profile['oauth'], onChange: () => void, first: boolean): ChoicesHandle {
  const unavailable = (kind: 'google' | 'microsoft'): string | undefined => (oauth[kind] ? undefined : t('mailboxes.oauthUnavailable', { prefix: kind.toUpperCase() }));
  // Any standard mailbox comes first, and is chosen to begin with: it is the one way that works with every host.
  const options = [
    { value: 'imap', title: t('mailboxes.imapTitle'), hint: t('mailboxes.imapHint') },
    { value: 'google', title: t('mailboxes.connectGoogle'), hint: unavailable('google'), disabled: !oauth.google },
    { value: 'microsoft', title: t('mailboxes.connectMicrosoft'), hint: unavailable('microsoft'), disabled: !oauth.microsoft },
  ];
  // Getting started, the hosts are words to press, each one word: those that can be chosen, the one that works with every host first, and nothing said of the others.
  const offered = first ? SHORT.filter(([value]) => !options.find((option) => option.value === value)?.disabled).map(([value, title]) => ({ value, title: t(title) })) : options;
  return Choices({ legend: t('mailboxes.where'), name: 'host', value: 'imap', pills: first, options: offered, onChange });
}

/** ConnectMailbox by signing in at its host: the way there. */
function hostSignIn(kind: string, shared: boolean): HTMLElement[] {
  const provider = kind === 'google' ? t('mailboxes.connectGoogle') : t('mailboxes.connectMicrosoft');
  return [
    Block(Text({ muted: true }, t('mailboxes.oauthIntro'))),
    ButtonLink(t('mailboxes.continueAt', { provider }), { href: hostSignInAddress(kind, shared ? '?shared=1' : ''), variant: 'primary' }),
  ];
}

/** The form for a mailbox reached by its servers, with the advice about who really hosts its address. */
function serversFormWithAdvice(first: boolean, shared: () => boolean, host: ChoicesHandle, onHostChosen: () => void) {
  const byServers = MailboxByServersForm(first, shared);
  const advice = MailHostAdvice({ oauth: me().oauth, host, propose: byServers.propose, searching: byServers.searching, onHostChosen });
  byServers.email.addEventListener('change', () => void advice.find(byServers.email.value));
  return { form: byServers.form, advice };
}

/** What who gets started is told: what saras reads, and who will see it when the mailbox is the team's. */
const introFirst = (): string => [t('mailboxes.connectIntroFirst'), sharedFirst() && t('mailboxes.sharedFirst', { organization: me().organization.name })].filter(Boolean).join(' ');

/** Whether the server is set up for a host other than a standard mailbox: the choice of a host is worth showing to who gets started only then. */
const severalHosts = (): boolean => me().oauth.google || me().oauth.microsoft;

/** Connecting a mailbox: whose it is, where it is hosted, then what that host asks for. Getting started, only what must be answered is asked. */
export function connectMailboxPage(first: boolean, oauthError: Child): void {
  // What the chosen host asks for: a form for IMAP, a trip to the provider for the others.
  const detail = Card({});
  const showDetail = (): void => detail.replaceChildren(...(host.value() === 'imap' ? [byServers.form] : hostSignIn(host.value(), shared())));
  const whose = isAdmin() && !first ? whoseChoice(showDetail) : null;
  const shared = (): boolean => (first ? sharedFirst() : whose?.value() === 'shared');
  const host = hostChoice(me().oauth, showDetail, first);
  const byServers = serversFormWithAdvice(first, shared, host, showDetail);
  showDetail();
  pathPage(first && 'connect',
    { title: t('mailboxes.connectTitle'), intro: first ? introFirst() : t('mailboxes.connectIntro'), crumbs: first ? [] : [{ label: t('mailboxes.title'), href: '#/mailboxes' }] },
    oauthError,
    byServers.advice.element,
    whose && Card({}, whose.element),
    (!first || severalHosts()) && Card({}, host.element),
    detail,
  );
  if (first) void byServers.advice.find(me().email);
}
