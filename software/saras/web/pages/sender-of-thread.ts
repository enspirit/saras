// What a member says of a sender from a conversation to sort (decisions 0071, 0076, 0077): under its email, beside Reply, the steps that
// put a conversation away; once it is, "always", offered by the notice that says so (decisions 0122, 0123): that what this address writes, or
// what everyone at its domain writes, is put there, in the mailbox the conversation arrived in: what is to sort now, and every email of
// theirs that arrives from now on, a reply in a conversation put away included (decision 0103).
// And what a conversation says when a rule put it where it stands.

import { isUs } from '../../shared/email.ts';
import type { EmailSummary, EmailWithItsReply } from '../../shared/email.ts';
import { domainPattern } from '../../shared/rule.ts';
import { t } from '../i18n.ts';
import { FIRST_STEP, SINKS } from '../../shared/workflow.ts';
import type { StepKey } from '../../shared/workflow.ts';
import { guard, messageOf, notify, undoing } from './actions.ts';
import { showPage } from '../navigation.ts';
import { iconOf, movesOf, nameOfStep } from './marks.ts';
import type { Done, ThreadMove } from './reading.ts';
import { Button, ButtonLink } from '../ui/atoms/button.ts';
import type { Child } from '../ui/dom.ts';
import { GroupedMenu } from '../ui/molecules/menu.ts';
import type { Noticed } from '../ui/molecules/notice-card.ts';
import { ThreadFootAside } from '../ui/molecules/thread-message.ts';
import { ruleDialog } from './line-dialog.ts';

/** So many steps that put a conversation away have a button each beside Reply; more of them are behind one. */
const SINKS_SHOWN = 2;

/** What putting a conversation to sort away in a step is called: what the move that leads there says; the name of the step, when none does. */
const putting = (sink: StepKey): string => movesOf(FIRST_STEP).find((move) => move.to === sink)?.label ?? nameOfStep(sink);

/** The steps that put the conversation away, a member's move each: a button each, or one that lists them when they are many. */
function sinks(move: ThreadMove): Child {
  const choices = SINKS.map(({ key }) => ({ label: putting(key), icon: iconOf(key), onPick: () => move(key) }));
  if (choices.length > SINKS_SHOWN) return GroupedMenu(t('rules.setAside'), [{ title: t('workflow.otherSteps'), choices }], { size: 'medium', align: 'end' });
  return choices.map(({ label, icon, onPick }) => Button(label, { icon, onClick: onPick }));
}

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
 * says of it (decision 0123), which opens the dialog of the rule of its sender's address, filled in: on any email of theirs, to that step (decision 0103);
 * the dialog says everyone at its domain too. Nothing is written until the member confirms. Nothing from another step, nor to one
 * that is not a sink, nor for a conversation we started.
 */
export function alwaysAfter(starter: Starter, from: string, to: string): Noticed | undefined {
  const address = starter.fromAddr.trim().toLowerCase();
  const sink = SINKS.find(({ key }) => key === to)?.key;
  if (from !== FIRST_STEP || !sink || starter.ours || !domainPattern(address)) return undefined;
  const asked = { on: 'email' as const, gives: { status: sink } };
  const action = { label: t('rules.always', { move: putting(sink).toLocaleLowerCase() }), onClick: guard(() => ruleDialog(starter, { pattern: address, subject: null }, toldWherever, asked)) };
  return { icon: iconOf(sink) ?? 'archive', said: nameOfStep(sink), what: starter.called, action };
}

/** Who began the conversation of `started`, its first email, as Always reads them. */
export const starterOf = (started: EmailSummary): Starter => ({ fromAddr: started.fromAddr, mailbox: started.mailbox, ours: isUs(started), called: started.title || started.subject || t('mailbox.noSubject') });

/**
 * What a conversation to sort that someone else started offers beside Reply (decision 0076): to put it away, a button per step that
 * does, or one that lists them; once it is, the notice offers Always (decision 0122). Its sender is who wrote its first email, as the
 * rule reads it (decision 0077), whoever wrote since. Nothing for any other conversation, nor in a workflow where no step puts one away.
 */
export function setAside(started: EmailSummary, email: EmailWithItsReply, move: ThreadMove): Child {
  if (email.status !== FIRST_STEP || isUs(started) || !domainPattern(started.fromAddr.trim().toLowerCase()) || SINKS.length === 0) return null;
  return ThreadFootAside(sinks(move));
}

/** What the sorting lines gave a conversation, said: where it stands, else values of it; nothing once a member moved it and changed them. */
const saidByRule = (email: EmailWithItsReply): string | null =>
  email.sortedBy === 'sorting' ? t('rules.sortedByLines') : Object.values(email.attributes).some((value) => value.rule === 'sorting') ? t('rules.valuedByLines') : null;

/**
 * What a conversation says when a rule put it where it stands, or gave it values: a quiet link to the rules, at the end of its
 * attributes, which says it in full as its tooltip and to a screen reader.
 */
export function sortedByRule(email: EmailWithItsReply): Child {
  const said = saidByRule(email);
  if (!said) return null;
  const mark = ButtonLink(t('rules.byRule'), { href: '#/rules', variant: 'ghost', size: 'small', icon: 'play', title: `${said} ${t('rules.seeRules')}` });
  mark.setAttribute('aria-label', `${said} ${t('rules.seeRules')}`);
  return mark;
}
