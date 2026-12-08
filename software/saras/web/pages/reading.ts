// Reading an email: its header, the decisions about it, its text, and under it the reply
// that was sent or the place to write one.

import { attributesOfEmail } from './email-attributes.ts';
import type { AttributeValue } from '../../shared/attribute.ts';
import type { EmailWithItsReply } from '../../shared/email.ts';
import type { Prompt } from '../../shared/prompt.ts';
import type { Reply } from '../../shared/reply.ts';
import { problemText } from '../api.ts';
import { markEmail } from '../api/sorting.ts';
import { t } from '../i18n.ts';
import { fmtFull, fmtWhen } from '../i18n/dates.ts';
import { ActionButton, toast } from './actions.ts';
import { markableValues, naturalNextOf, nameOf } from './marks.ts';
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
import { Message, MessageAsWritten, MessageViews } from '../ui/molecules/message.ts';
import type { MessageView } from '../ui/molecules/message.ts';
import { MessageText } from '../ui/molecules/message-text.ts';
import { Panel } from '../ui/molecules/panel.ts';
import { Reading, ReadingHeader } from '../ui/organisms/reading.ts';
import { ClosedDock } from '../ui/organisms/reply-dock.ts';

/** After a decision about the email: says so, and goes back to the list. */
type Done = (message: string) => void;

/** Who sorted the email, as a badge label. The AI did, on emails fetched when it could. */
function triageSourceLabel(source: EmailWithItsReply['triageSource']): string {
  if (source === 'ai') return t('reading.triage.ai');
  if (source === 'rule') return t('reading.triage.rule');
  if (source === 'user') return t('reading.triage.user');
  return t('reading.triage.unknown');
}

const isWaiting = (email: EmailWithItsReply): boolean => email.status === 'todo';
/** The reply this email got, once it has one. */
const replyOf = (email: EmailWithItsReply): Reply | null => (email.status === 'sent' ? email.reply : null);

const deciding = (decide: (emailId: number) => Promise<unknown>, email: EmailWithItsReply, message: string, done: Done) => async (): Promise<void> => {
  await decide(email.id);
  done(message);
};

/**
 * Decisions about the email itself, which sit with the email: the natural next steps of its thread as buttons, and every other step
 * in a menu of its own, which a member opens when they need it.
 */
function decisions(email: EmailWithItsReply, done: Done): Child {
  const natural = naturalNextOf(email.status);
  const others = markableValues().filter((value) => value.key !== email.status && !natural.includes(value));
  const moveTo = (value: AttributeValue) => deciding((id: number) => markEmail(id, value.key), email, t('composer.marked', { label: nameOf(value) }), done);
  return [
    natural.map((value) => ActionButton(nameOf(value), '…', moveTo(value), { variant: 'ghost', size: 'small' })),
    others.length > 0 && GroupedMenu('…', [{ title: t('composer.markAs'), choices: others.map((value) => ({ label: nameOf(value), onPick: moveTo(value) })) }]),
  ];
}

/** The verdict line: who sorted the email, and why. */
function verdict(email: EmailWithItsReply): Child {
  return email.triageReason && [
    Badge(triageSourceLabel(email.triageSource), 'neutral'),
    email.triageReasonCode ? problemText({ code: email.triageReasonCode, params: {}, message: email.triageReason }) : email.triageReason,
  ];
}

function emailHeader(email: EmailWithItsReply, done: Done): HTMLElement {
  const names = (list: { name: string; address: string }[]): string => list.map((a) => a.name || a.address).join(', ');
  return ReadingHeader({
    subject: email.subject || t('mailbox.noSubject'),
    actions: decisions(email, done),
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

/** Set aside: no reply is expected, so the reply area opens only when asked for. */
function closedReplyArea(email: EmailWithItsReply, prompts: Prompt[], done: Done): HTMLElement {
  const closed: HTMLElement = ClosedDock(
    email.status === 'ignored' ? t('composer.closedIgnored') : t('composer.closedNone'),
    Button(t('composer.replyAnyway'), { size: 'small', icon: 'reply', onClick: () => closed.replaceWith(replyArea(email, prompts, done)) }),
  );
  return closed;
}

/** The email itself: as it was written when it can be shown so, with its text one click away; its text otherwise. */
function originalOf(email: EmailWithItsReply): Child {
  const asText: MessageView = { label: t('reading.asText'), show: () => MessageText(email.bodyText, t('reading.earlier')) };
  if (!email.hasHtml) return email.bodyText ? MessageViews([asText]) : Text({ muted: true }, t('reading.erased'));
  const asWritten: MessageView = { label: t('reading.asWritten'), show: () => MessageAsWritten(`/api/emails/${email.id}/html`, t('reading.frameTitle')) };
  return MessageViews([asWritten, asText], email.hostedImagesHeld ? { label: t('reading.imagesHeldShort'), explanation: t('reading.imagesHeld') } : undefined);
}

/** `backHref` is the list the email was opened from: where one returns once it is dealt with. */
export function emailDetail(email: EmailWithItsReply, prompts: Prompt[], backHref: string): Child {
  const done: Done = (message) => {
    toast(message);
    location.hash = backHref;
  };
  const header = emailHeader(email, done);
  const original = originalOf(email);
  const sent = replyOf(email);
  const attributes = attributesOfEmail(email, session.attributes);
  if (sent) return Reading({ header, toolbar: attributes }, original, sentReply(sent));
  if (isWaiting(email)) return Reading({ header, toolbar: attributes, dock: replyArea(email, prompts, done) }, original);
  return Reading({ header, toolbar: attributes, dock: closedReplyArea(email, prompts, done) }, original);
}
