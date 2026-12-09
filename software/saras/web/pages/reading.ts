// Reading an email of a thread (thread-reading.ts): the buttons that move its thread, its text,
// the draft kept for it, and the place to write a reply, which opens on that draft.

import type { EmailWithItsReply } from '../../shared/email.ts';
import type { Prompt } from '../../shared/prompt.ts';
import type { Reply } from '../../shared/reply.ts';
import { markEmail } from '../api/sorting.ts';
import { t } from '../i18n.ts';
import { fmtWhen } from '../i18n/dates.ts';
import { ActionButton } from './actions.ts';
import { movesOf, nameOfStep, replyableAt } from './marks.ts';
import { called } from './people.ts';
import { draftSettled } from './keeping-a-draft.ts';
import { replyArea } from './replying.ts';
import type { Follows } from './replying.ts';
import { me } from '../session.ts';
import { Badge } from '../ui/atoms/badge.ts';
import { Prose, RichText, Text } from '../ui/atoms/text.ts';
import type { Child } from '../ui/dom.ts';
import { Message, MessageAsWritten } from '../ui/molecules/message.ts';
import { MessageText } from '../ui/molecules/message-text.ts';
import { Panel } from '../ui/molecules/panel.ts';
import { linesSaid } from '../ui/text-parts.ts';

/** After a decision about the email: says so, and shows what its list says follows. */
export type Done = (message: string) => void;

/** A decision is taken once what the reply area holds is kept: the step it leads to may be one no draft is written from. */
const deciding = (decide: (emailId: number) => Promise<unknown>, email: EmailWithItsReply, message: string, done: Done) => async (): Promise<void> => {
  await draftSettled();
  await decide(email.id);
  done(message);
};

/** Where the thread of the email stands is a member's to say, with these buttons and nothing else: the moves its step offers. */
export function decisions(email: EmailWithItsReply, done: Done): Child {
  const moveTo = (to: string) => deciding((id: number) => markEmail(id, to), email, t('composer.marked', { label: nameOfStep(to) }), done);
  return movesOf(email.status).map(({ to, label, icon }) => ActionButton(label, '…', moveTo(to), { variant: 'ghost', size: 'small', icon }));
}

/** A reply kept as a draft: by whom, to whom, and whether the proposal was changed. */
function replyPanel(r: Reply): Child {
  const draft = r.mode === 'draft';
  const author = r.by && r.by !== me().email ? called(r.byName, r.by) : null;
  const facts: [string, Child][] = [[t('composer.to'), r.to.join(', ')]];
  if (r.cc.length) facts.push([t('composer.cc'), r.cc.join(', ')]);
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
  // As written whenever the email has HTML, in a frame as tall as what its text says, else its text; the held-back images are said under it.
  if (email.hasHtml) return [MessageAsWritten(`/api/emails/${email.id}/html`, t('reading.frameTitle'), linesSaid(email.bodyText)), email.hostedImagesHeld && Text({ small: true, muted: true }, t('reading.imagesHeld'))];
  return email.bodyText ? MessageText(email.bodyText, t('reading.earlier')) : Text({ muted: true }, t('reading.erased'));
}

/** The draft kept for an email, where no reply area opens on it: in a step no reply is written from, or under an email that is not the one answered. */
export const draftUnder = (email: EmailWithItsReply, inReplyArea: boolean): Child => (!inReplyArea && email.reply?.mode === 'draft' ? replyPanel(email.reply) : undefined);

/** The reply area of an email, where the workflow says a reply can be written from the step it stands in, and nowhere else; `above` is said first in it. */
export function dockOf(email: EmailWithItsReply, prompts: Prompt[], follows: Follows, above?: Child): Child {
  return replyableAt(email.status) ? replyArea(email, prompts, follows, above) : undefined;
}
