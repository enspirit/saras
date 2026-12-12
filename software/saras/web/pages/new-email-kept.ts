// Keeping a new email as a draft, as a reply is kept and by the same keeper (draft-keeper.ts): what the member writes is kept by
// itself, a moment after the last change. One button drops it. Emptied of everything, the draft is dropped too.

import type { NewEmail } from '../../shared/new-email.ts';
import { discardNewEmail, saveNewEmailAsDraft } from '../api/composing.ts';
import { t } from '../i18n.ts';
import { fmtWhen } from '../i18n/dates.ts';
import { run } from '../operation.ts';
import { ActionButton } from './actions.ts';
import { keeperOf } from './draft-keeper.ts';
import type { DraftKeeper, Written } from './draft-keeper.ts';
import { isBlank, writtenIn } from './new-email-written.ts';
import type { NewEmailWriting } from './new-email-written.ts';

/** DiscardNewEmail, when the server keeps something of it: it then has no number any more. */
async function drop({ number }: NewEmailWriting): Promise<void> {
  const id = number.known();
  if (id === undefined) return;
  await run(discardNewEmail, id);
  number.forget();
}

/** A new email as its keeper asks it. With a file waiting it is a draft, whatever is written of it (decision 0073). */
const asWritten = (writing: NewEmailWriting): Written => ({
  asItStands: () => JSON.stringify([{ ...writtenIn(writing), id: 0 }, writing.files()]),
  some: () => !isBlank(writtenIn(writing)) || writing.files() > 0,
  save: () => writing.number.ask((id) => run(saveNewEmailAsDraft, { ...writtenIn(writing), id })),
  drop: () => drop(writing),
});

/** Keeps the new email from now on. It is given as it opens, on the draft kept when there is one: that needs no keeping. */
export function keepNewEmail(writing: NewEmailWriting, draft: NewEmail | null, dropped: () => void): DraftKeeper {
  const k = keeperOf(asWritten(writing), draft !== null);
  if (draft) k.status.say('saved', t('composer.draftSaved', { when: fmtWhen(draft.savedAt) }));
  // A file is held by a draft on the server from the moment it is attached: what is written is then kept with it, as it stands.
  writing.changed = () => k.changed(writing.files() > 0);
  /** DiscardNewEmail: the draft is dropped, when the server holds one, and the page is told. */
  const discard = async (): Promise<void> => {
    k.stop();
    await k.after(() => drop(writing));
    dropped();
  };
  const button = ActionButton(t('composer.discardDraft'), t('composer.discarding'), discard, { variant: 'ghost', icon: 'trash', title: t('newEmail.discardTitle') });
  return { status: k.status.element, discard: button, settle: k.settle, resume: k.resume };
}
