// Reading an email: its header, the decisions about it, its text, and under it the reply
// that was sent or the place to write one.

import { attributesOfEmail } from './email-attributes.ts';
import type { EmailWithItsReply } from '../../shared/email.ts';
import type { Prompt } from '../../shared/prompt.ts';
import type { Reply } from '../../shared/reply.ts';
import { problemText } from '../api.ts';
import { markEmail } from '../api/sorting.ts';
import { t } from '../i18n.ts';
import { fmtFull, fmtWhen } from '../i18n/dates.ts';
import { ActionButton, toast } from './actions.ts';
import { iconOf, markableValues, movesOf, nameOf, replyableAt, stepOf } from './marks.ts';
import { called } from './people.ts';
import { replyArea } from './replying.ts';
import { me, session } from '../session.ts';
import { Badge } from '../ui/atoms/badge.ts';
import { Button } from '../ui/atoms/button.ts';
import { Notice } from '../ui/atoms/notice.ts';
import { Prose, RichText, Text } from '../ui/atoms/text.ts';
import type { Child } from '../ui/dom.ts';
import { Block } from '../ui/molecules/field.ts';
import { GroupedMenu } from '../ui/molecules/selection-bar.ts';
import { Message, MessageAsWritten } from '../ui/molecules/message.ts';
import { MessageText } from '../ui/molecules/message-text.ts';
import { Panel } from '../ui/molecules/panel.ts';
import { Reading, ReadingHeader } from '../ui/organisms/reading.ts';
import { ClosedDock } from '../ui/organisms/reply-dock.ts';

/** After a decision about the email: says so, and goes back to the list. */
export type Done = (message: string) => void;

/** Who sorted the email, as a badge label. The AI did, on emails fetched when it could. */
function triageSourceLabel(source: EmailWithItsReply['triageSource']): string {
  if (source === 'ai') return t('reading.triage.ai');
  if (source === 'rule') return t('reading.triage.rule');
  if (source === 'user') return t('reading.triage.user');
  return t('reading.triage.unknown');
}

/** The reply this email got, once it has one. */
const replyOf = (email: EmailWithItsReply): Reply | null => (email.status === 'sent' ? email.reply : null);

const deciding = (decide: (emailId: number) => Promise<unknown>, email: EmailWithItsReply, message: string, done: Done) => async (): Promise<void> => {
  await decide(email.id);
  done(message);
};

/**
 * Decisions about the email itself, which sit with the email: the moves its step offers, as buttons, and every other step in a menu
 * which a member opens when they need it.
 */
export function decisions(email: EmailWithItsReply, done: Done): Child {
  const moves = movesOf(email.status);
  const others = markableValues().filter((value) => value.key !== email.status && !moves.some((move) => move.to === value.key));
  const moveTo = (to: string, label: string) => deciding((id: number) => markEmail(id, to), email, t('composer.marked', { label }), done);
  const named = (key: string): string => nameOf(stepOf(key) ?? { key, label: key });
  return [
    moves.map(({ to, label, icon }) => ActionButton(label, '…', moveTo(to, named(to)), { variant: 'ghost', size: 'small', icon })),
    others.length > 0 && GroupedMenu('…', [{ title: t('workflow.otherSteps'), choices: others.map((value) => ({ label: nameOf(value), icon: iconOf(value.key), onPick: moveTo(value.key, nameOf(value)) })) }]),
  ];
}

/** The verdict line: who sorted the email, and why. */
function verdict(email: EmailWithItsReply): Child {
  return email.triageReason && [
    Badge(triageSourceLabel(email.triageSource), 'neutral'),
    email.triageReasonCode ? problemText({ code: email.triageReasonCode, params: {}, message: email.triageReason }) : email.triageReason,
  ];
}

/** The header of an email: its subject, who sent it and to whom, its files, when, and the verdict; its decisions when `actions` is said. */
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
    triage: verdict(email),
  });
}

/** The reply that was sent or filed as a draft: by whom, to whom, and whether the proposal was changed. */
function sentReply(r: Reply): Child {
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
    draft && Block(Notice('info', t('reply.draftNotice'))),
    Message(r.finalHtml ? RichText(r.finalHtml) : Prose(r.finalText || t('reply.textErased'))),
  );
}


/** The email itself: as it was written when it can be shown so, with its text one click away; its text otherwise. */
export function originalOf(email: EmailWithItsReply): Child {
  // As written whenever the email has HTML, else its text; the held-back images are said under it.
  if (email.hasHtml) return [MessageAsWritten(`/api/emails/${email.id}/html`, t('reading.frameTitle')), email.hostedImagesHeld && Text({ small: true, muted: true }, t('reading.imagesHeld'))];
  return email.bodyText ? MessageText(email.bodyText, t('reading.earlier')) : Text({ muted: true }, t('reading.erased'));
}

/** What an email shows under its header: the text as it was written, and the reply sent or filed for it. */
export function bodyOf(email: EmailWithItsReply): Child {
  const sent = replyOf(email);
  return sent ? [originalOf(email), sentReply(sent)] : originalOf(email);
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
