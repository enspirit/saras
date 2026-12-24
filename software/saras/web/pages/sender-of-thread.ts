// What a member says of a sender from a conversation to sort (decisions 0071, 0077, 0130): under its email, beside Reply, a rule for it;
// once it is put away, a rule too, offered by the notice that says so (decisions 0122, 0123): that what this address writes, or
// what everyone at its domain writes, is put there, in the mailbox the conversation arrived in: what is to sort now, and every
// conversation of theirs that starts from now on (decision 0126).
// And what a conversation says when a rule put it where it stands.

import { isUs } from '../../shared/email.ts';
import type { EmailSummary, EmailWithItsReply } from '../../shared/email.ts';
import { domainPattern } from '../../shared/rule.ts';
import { t } from '../i18n.ts';
import { FIRST_STEP, SINKS } from '../../shared/workflow.ts';
import { guard, messageOf, notify, undoing } from './actions.ts';
import { showPage } from '../navigation.ts';
import { iconOf, nameOfStep } from './marks.ts';
import type { Done } from './reading.ts';
import { Button } from '../ui/atoms/button.ts';
import type { Child } from '../ui/dom.ts';
import type { Noticed } from '../ui/molecules/notice-card.ts';
import { ThreadFootAside } from '../ui/molecules/thread-message.ts';
import { ruleDialog, rulesMenu } from './line-dialog.ts';
import { rulesDialog } from './rules-of-email.ts';

/** What follows a rule written from the notice, wherever the reader is by then: it is told, with the way to take it back, and the page is shown again. */
const toldWherever: Done = (message, undo) => {
  const takeBack = (): void => void undo?.().then(showPage, (e) => notify(messageOf(e), true));
  notify(message, false, undo && undoing(takeBack));
  showPage();
};

/** Who began a conversation, as Always reads them: their address, the mailbox it arrived in, and whether it is us; and what the conversation is called. */
export interface Starter {
  fromAddr: string;
  mailbox: string;
  ours: boolean;
  called: string;
}

/**
 * "Always", offered once a conversation to sort that someone else started was put away (decision 0122): what the notice of the page
 * says of it (decision 0123), which opens the dialog of the rule of its sender's address, filled in: on a conversation that starts, to that step (decision 0126);
 * the dialog says everyone at its domain too. Nothing is written until the member confirms. Nothing from another step, nor to one
 * that is not a sink, nor for a conversation we started.
 */
export function alwaysAfter(starter: Starter, from: string, to: string): Noticed | undefined {
  const address = starter.fromAddr.trim().toLowerCase();
  const sink = SINKS.find(({ key }) => key === to)?.key;
  if (from !== FIRST_STEP || !sink || starter.ours || !domainPattern(address)) return undefined;
  const asked = { on: 'start' as const, gives: { status: sink } };
  const action = { label: t('rules.always'), onClick: guard(() => ruleDialog(starter, { pattern: address, subject: null }, toldWherever, asked)) };
  return { icon: iconOf(sink) ?? 'archive', said: nameOfStep(sink), what: starter.called, action };
}

/** Who began the conversation of `started`, its first email, as Always reads them. */
export const starterOf = (started: EmailSummary): Starter => ({ fromAddr: started.fromAddr, mailbox: started.mailbox, ours: isUs(started), called: started.title || started.subject || t('mailbox.noSubject') });

/**
 * What a conversation to sort that someone else started offers beside Reply (decision 0130): the rules of its first email, for its
 * sender, their domain, its subject (decision 0077), whoever wrote since. Moving it is the path's, at the top. Nothing for any other conversation.
 */
export function rulesBeside(started: EmailSummary, email: EmailWithItsReply, done: Done): Child {
  if (email.status !== FIRST_STEP || isUs(started)) return null;
  const rules = rulesMenu(started, done);
  return rules && ThreadFootAside(rules);
}

/** What the sorting lines gave a conversation, said: where it stands, else values of it; nothing once a member moved it and changed them. */
const saidByRule = (email: EmailWithItsReply): string | null =>
  email.sortedBy === 'sorting' ? t('rules.sortedByLines') : Object.values(email.attributes).some((value) => value.rule === 'sorting') ? t('rules.valuedByLines') : null;

/**
 * What a conversation says when a rule put it where it stands, or gave it values: a quiet button at the end of its
 * attributes, which opens which rule it was (decision 0156), and says it in full as its tooltip and to a screen reader.
 */
export function sortedByRule(email: EmailWithItsReply, done: Done): Child {
  const said = saidByRule(email);
  if (!said) return null;
  const mark = Button(t('rules.byRule'), { variant: 'ghost', size: 'small', icon: 'play', opens: 'dialog', title: `${said} ${t('rules.seeWhich')}`, onClick: guard(() => rulesDialog(email.id, done)) });
  mark.setAttribute('aria-label', `${t('rules.byRule')}. ${said} ${t('rules.seeWhich')}`);
  return mark;
}
