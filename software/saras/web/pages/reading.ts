// Reading an email: its header, the buttons that move its thread, its text, and under it the
// reply that was sent and the place to write one, which opens on the draft kept for it.

import { attributesOfEmail } from './email-attributes.ts';
import type { EmailWithItsReply } from '../../shared/email.ts';
import type { Prompt } from '../../shared/prompt.ts';
import type { Reply } from '../../shared/reply.ts';
import { markEmail } from '../api/sorting.ts';
import { t } from '../i18n.ts';
import { fmtFull, fmtWhen } from '../i18n/dates.ts';
import { ActionButton, toast } from './actions.ts';
import { iconOf, movesOf, nameOf, nameOfStep, replyableAt, steps } from './marks.ts';
import { called } from './people.ts';
import { replyArea } from './replying.ts';
import { me, session } from '../session.ts';
import { Badge } from '../ui/atoms/badge.ts';
import { Prose, RichText, Text } from '../ui/atoms/text.ts';
import type { Child } from '../ui/dom.ts';
import { GroupedMenu } from '../ui/molecules/selection-bar.ts';
import { Message, MessageAsWritten } from '../ui/molecules/message.ts';
import { MessageText } from '../ui/molecules/message-text.ts';
import { Panel } from '../ui/molecules/panel.ts';
import { Reading, ReadingHeader } from '../ui/organisms/reading.ts';

/** After a decision about the email: says so, and goes back to the list. */
export type Done = (message: string) => void;

/** The reply sent to this email from saras, once one was. */
const replyOf = (email: EmailWithItsReply): Reply | null => (email.reply?.mode === 'sent' ? email.reply : null);

const deciding = (decide: (emailId: number) => Promise<unknown>, email: EmailWithItsReply, message: string, done: Done) => async (): Promise<void> => {
  await decide(email.id);
  done(message);
};

/**
 * Where the thread of the email stands is a member's to say, with these buttons and nothing else: the moves its step offers, and every
 * other step in a menu which a member opens when they need it.
 */
export function decisions(email: EmailWithItsReply, done: Done): Child {
  const moves = movesOf(email.status);
  const others = steps().filter((value) => value.key !== email.status && !moves.some((move) => move.to === value.key));
  const moveTo = (to: string, label: string) => deciding((id: number) => markEmail(id, to), email, t('composer.marked', { label }), done);
  return [
    moves.map(({ to, label, icon }) => ActionButton(label, '…', moveTo(to, nameOfStep(to)), { variant: 'ghost', size: 'small', icon })),
    others.length > 0 && GroupedMenu('…', [{ title: t('workflow.otherSteps'), choices: others.map((value) => ({ label: nameOf(value), icon: iconOf(value.key), onPick: moveTo(value.key, nameOf(value)) })) }]),
  ];
}

/** The header of an email: its subject, who sent it and to whom, its files, and when; its decisions when `actions` is said. */
export function emailHeader(email: EmailWithItsReply, done: Done, actions = true): HTMLElement {
  const names = (list: { name: string; address: string }[]): string => list.map((a) => a.name || a.address).join(', ');
  return ReadingHeader({
    subject: email.subject || t('mailbox.noSubject'),
    actions: actions ? decisions(email, done) : undefined,
    sender: { name: email.fromName || email.fromAddr, address: email.fromName ? email.fromAddr : undefined },
    to: email.cc.length ? t('reading.toCc', { to: names(email.to) || email.mailbox, cc: names(email.cc) }) : t('reading.to', { to: names(email.to) || email.mailbox }),
    attachments: email.attachments.map((a, place) => ({ name: a.name || a.type, href: email.attachmentsOpen ? `/api/emails/${email.id}/attachments/${place}` : undefined })),
    date: fmtWhen(email.date),
    dateTitle: fmtFull(email.date),
  });
}

/** A reply to an email, sent or kept as a draft: by whom, to whom, and whether the proposal was changed. */
function replyPanel(r: Reply): Child {
  const draft = r.mode === 'draft';
  const author = r.by && r.by !== me().email ? called(r.byName, r.by) : null;
  const facts: [string, Child][] = [[t('composer.to'), r.to.join(', ')]];
  if (r.cc.length) facts.push([t('composer.cc'), r.cc.join(', ')]);
  if (r.changeReason) facts.push([t('reply.why'), r.changeReason]);
  return Panel({
    icon: 'check',
    title: draft ? t('reply.draftTitle') : t('reply.sentTitle'),
    meta: [author && `${t('reply.by', { user: author })} · `, fmtWhen(r.sentAt)],
    // An edited proposal is a fact, not a problem.
    badges: [Badge(r.wasEdited ? t('reply.edited') : t('reply.unedited'), 'neutral')],
    facts,
  },
    Message(r.finalHtml ? RichText(r.finalHtml) : Prose(r.finalText || t('reply.textErased'))),
  );
}


/** The email itself: as it was written when it can be shown so, with its text one click away; its text otherwise. */
export function originalOf(email: EmailWithItsReply): Child {
  // As written whenever the email has HTML, else its text; the held-back images are said under it.
  if (email.hasHtml) return [MessageAsWritten(`/api/emails/${email.id}/html`, t('reading.frameTitle')), email.hostedImagesHeld && Text({ small: true, muted: true }, t('reading.imagesHeld'))];
  return email.bodyText ? MessageText(email.bodyText, t('reading.earlier')) : Text({ muted: true }, t('reading.erased'));
}

/** The draft kept for an email, where no reply area opens on it: in a step no reply is written from, or under an email that is not the one answered. */
export const draftUnder = (email: EmailWithItsReply, inReplyArea: boolean): Child => (!inReplyArea && email.reply?.mode === 'draft' ? replyPanel(email.reply) : undefined);

/** What an email shows under its header: the text as it was written, and the reply sent to it. */
export function bodyOf(email: EmailWithItsReply): Child {
  const sent = replyOf(email);
  return [originalOf(email), sent && replyPanel(sent), draftUnder(email, replyableAt(email.status))];
}

/** The reply area of an email, where the workflow says a reply can be written from the step it stands in, and nowhere else. */
export function dockOf(email: EmailWithItsReply, prompts: Prompt[], done: Done): Child {
  return replyableAt(email.status) ? replyArea(email, prompts, done) : undefined;
}

/** `backHref` is the list the email was opened from: where one returns once it is dealt with. */
export function emailDetail(email: EmailWithItsReply, prompts: Prompt[], backHref: string): Child {
  const done: Done = (message) => {
    toast(message);
    location.hash = backHref;
  };
  return Reading({ header: emailHeader(email, done), toolbar: attributesOfEmail(email, session.attributes), dock: dockOf(email, prompts, done) }, bodyOf(email));
}
