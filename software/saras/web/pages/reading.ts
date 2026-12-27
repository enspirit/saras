// Reading an email of a thread (thread-reading.ts): the buttons that move its thread, its text,
// and the draft kept for it where no reply is written any more.

import type { EmailWithItsReply } from '../../shared/email.ts';
import type { Reply } from '../../shared/reply.ts';
import { markEmail } from '../api/sorting.ts';
import { t } from '../i18n.ts';
import { fmtWhen } from '../i18n/dates.ts';
import { guard } from './actions.ts';
import { nameOfStep, pathOf } from './marks.ts';
import { called } from './people.ts';
import { draftSettled } from './keeping-a-draft.ts';
import { sentFirst } from './reply-leaving.ts';
import { me } from '../session.ts';
import { Badge } from '../ui/atoms/badge.ts';
import { Prose, RichText, Text } from '../ui/atoms/text.ts';
import type { Child } from '../ui/dom.ts';
import { Message, MessageAsWritten } from '../ui/molecules/message.ts';
import { MessageText } from '../ui/molecules/message-text.ts';
import { Panel } from '../ui/molecules/panel.ts';
import { WorkflowPath } from '../ui/molecules/workflow-path.ts';
import type { Noticed } from '../ui/molecules/notice-card.ts';
import { linesSaid, partsOfText } from '../../shared/text-parts.ts';
import { smallScreen } from '../navigation.ts';
import { run } from '../operation.ts';

/** What follows a thing done, told by its message; with `undo`, the notice offers to take it back for a while; with `noticed`, it says that instead, and what it offers next. */
export type Done = (message: string, undo?: () => Promise<unknown>, noticed?: Noticed) => void;

/** What the notice says of a move, by the step the thread was moved to: Always, once a thread to sort is put away (decision 0122); nothing for any other. */
export type Offered = (to: string) => Noticed | undefined;

/**
 * A decision is taken once what the reply area holds is kept: the step it leads to may be one no draft is written from;
 * and once what the member sent has left: a reply that is leaving does not leave from where none is written (decision 0067).
 */
const deciding = (decide: (emailId: number) => Promise<unknown>, email: EmailWithItsReply, message: string, done: Done, offered?: Noticed) => async (): Promise<void> => {
  await draftSettled();
  await sentFirst();
  await decide(email.id);
  done(message, undefined, offered);
};

/** The path of the workflow, in the reader's words. */
export const pathWords = () => ({ label: t('attributes.status'), menuLabel: t('workflow.everyStep') });

/** A move of the thread of the email to a step, a member's: it says so, unless the caller has other words for it, with what `offered` offers next; a failure is told and moves nothing. */
export type ThreadMove = (to: string, said?: string) => Promise<void>;
export const moveOf = (email: EmailWithItsReply, done: Done, offered?: Offered): ThreadMove => (to, said = t('composer.marked', { label: nameOfStep(to) })) =>
  guard(deciding((id: number) => run(markEmail, id, to), email, said, done, offered?.(to)))();

/**
 * Where the thread of the email stands, and the way to every other step: the path of the workflow, a member's to walk and nobody else's
 * (decision 0058). Nothing for an email that stands in no step. Once the server moved it, the path says so at once, before the board
 * the thread is read from is read again.
 */
export function decisions(email: EmailWithItsReply, done: Done, offered?: Offered): Child {
  if (pathOf(email.status).length === 0) return null;
  const at = (status: string): HTMLElement => WorkflowPath({ steps: pathOf(status), ...pathWords(), onMove: (to) => moveOf(email, standsIn(to), offered)(to) });
  const standsIn = (to: string): Done => (message, undo, next) => {
    path.replaceWith((path = at(to)));
    done(message, undo, next);
  };
  let path = at(email.status);
  return path;
}

/** A reply kept as a draft: by whom, to whom, and whether the proposal was changed. */
function replyPanel(r: Reply): Child {
  const draft = r.mode === 'draft';
  const author = r.by && r.by !== me().email ? called(r.byName, r.by) : null;
  const facts: [string, Child][] = [[t('composer.to'), r.to.join(', ')]];
  if (r.cc.length) facts.push([t('composer.cc'), r.cc.join(', ')]);
  if (r.bcc.length) facts.push([t('composer.bcc'), r.bcc.join(', ')]);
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


/**
 * How many lines an email as written takes. On a phone, at the width it has, a character counted wider than it is, and three lines more for what
 * its text does not say of its page (a list, the room around a paragraph): its frame is rather too tall than too short, since a frame that
 * scrolls inside the thread holds the thread back (decision 0125).
 */
const linesOf = (text: string): number => (smallScreen() ? linesSaid(text, Math.min(90, Math.floor(innerWidth / 8))) + 3 : linesSaid(text));

/** The email itself: as it was written when it can be shown so, with its text one click away; its text otherwise. */
export function originalOf(email: EmailWithItsReply): Child {
  // As written whenever the email has HTML, in a frame as tall as what its text says, else its text; an image held back is said under it.
  if (email.hasHtml) return [MessageAsWritten(`/api/emails/${email.id}/html`, t('reading.frameTitle'), linesOf(email.bodyText)), email.hostedImagesHeld && Text({ small: true, muted: true }, t('reading.imagesHeld'))];
  return email.bodyText ? MessageText(partsOfText(email.bodyText), t('reading.earlier')) : Text({ muted: true }, t('reading.erased'));
}

/** The draft kept for an email, in a step no reply is written from: there no row under the email resumes it, and it is read under the email it answers. */
export const draftUnder = (email: EmailWithItsReply, replyable: boolean): Child => (!replyable && email.reply?.mode === 'draft' ? replyPanel(email.reply) : undefined);
