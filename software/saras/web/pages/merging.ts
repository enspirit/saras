// Several conversations on one card (decision 0157): from a conversation open, the menu of its newest email received merges another into
// it, looked for in a dialog, and separates those merged; from a list, the ones ticked are merged into the first of them. What was
// merged is told, with the way to take it back.

import { isUs } from '../../shared/email.ts';
import { someOf } from '../../shared/board.ts';
import type { Address, EmailSummary, ThreadSummary } from '../../shared/email.ts';
import type { ThreadsMerged } from '../../shared/merged.ts';
import { readProcess } from '../api/boards.ts';
import { readEmail } from '../api/emails.ts';
import { readMailboxes } from '../api/mailboxes.ts';
import { mergeThreads, separateThread } from '../api/sorting.ts';
import { t } from '../i18n.ts';
import { run } from '../operation.ts';
import { guard, messageOf } from './actions.ts';
import { OFFERED, firstOf, mergeable, searchesOf } from './merge-offered.ts';
import type { Into } from './merge-offered.ts';
import type { Done } from './reading.ts';
import { entryOfThread } from './thread-entry.ts';
import type { Shown } from './thread-shown.ts';
import { Notice } from '../ui/atoms/notice.ts';
import { Slot } from '../ui/atoms/slot.ts';
import { Text } from '../ui/atoms/text.ts';
import type { Child } from '../ui/dom.ts';
import { formDialog } from '../ui/molecules/dialog.ts';
import { EmptyState } from '../ui/molecules/empty-state.ts';
import { Block } from '../ui/molecules/field.ts';
import type { MenuChoice } from '../ui/molecules/menu.ts';
import { SearchField } from '../ui/molecules/search-field.ts';
import { SegmentedChoice } from '../ui/molecules/segmented.ts';
import { ThreadPicks } from '../ui/molecules/thread-picks.ts';

/** What was merged, said, with Undo where separating puts back what was: not where one of them held others already, which Undo would separate too. */
export const mergeSaid = ({ conversations }: ThreadsMerged, named: number, into: number): { said: string; undo?: () => Promise<unknown> } =>
  ({ said: t('reading.merge.done', { count: conversations }), undo: conversations === named ? () => run(separateThread, into) : undefined });

/** Whom a conversation is with, by the email that begins it: who wrote it, or the first it went to when we did. */
async function theyOf(first: EmailSummary): Promise<Address> {
  const [to] = isUs(first) ? (await readEmail(first.id)).to : [];
  return to ?? { name: first.fromName, address: first.fromAddr };
}

/** The conversations of a mailbox as searched, whatever step they stand in: another mailbox, however busy, leaves none of them out. */
async function threadsIn(address: string, searches: string[]): Promise<ThreadSummary[]> {
  const mailbox = someOf((await readMailboxes()).filter(({ email }) => email === address).map(({ id }) => id));
  const read = await Promise.all(searches.map((search) => readProcess({ ...(mailbox && { mailbox }) }, undefined, search)));
  return read.flatMap(({ threads }) => threads);
}

/** The conversations found, as the cards of a list, as many as are offered at once, then that there are others; or that there are none, with that person when only theirs are looked for. */
const cardsOf = (threads: ThreadSummary[], typed: string, chosen: number, onPick: (id: number) => void, empty: string): HTMLElement =>
  ThreadPicks({ label: t('reading.merge.choose'), chosen, onPick, empty: EmptyState(empty), more: threads.length > OFFERED && t('reading.merge.others'), picks: threads.slice(0, OFFERED).map((e) => ({ value: e.emailId, entry: { ...entryOfThread(e, { mailboxes: [] }), marks: typed.split(/\s+/).filter(Boolean) } })) });

/** What the dialog looks for: the words typed, and whether with the same person only, as it opens. */
interface Asked { typed: string; same: boolean }

/** The conversations a dialog offers to merge, one of which is chosen: those with the same person, or with anyone, as searched. */
function offered(into: Into, name: string): { fields: Child; chosen: () => number } {
  const found = Slot();
  let asked: Asked = { typed: '', same: true };
  let chosen = 0;
  const look = async (now: Asked): Promise<void> => {
    asked = now;
    const read = await threadsIn(into.mailbox, searchesOf(now.typed, into.they, now.same));
    if (asked !== now) return;
    const threads = mergeable(read, into, now.same);
    if (!threads.slice(0, OFFERED).some(({ emailId }) => emailId === chosen)) chosen = 0;
    found.show(cardsOf(threads, now.typed, chosen, (id) => (chosen = id), now.same ? t('reading.merge.noneWith', { name }) : t('reading.merge.none')));
  };
  const ask = (more: Partial<Asked>): void => void look({ ...asked, ...more }).catch((e) => found.show(Notice('danger', messageOf(e))));
  const who = SegmentedChoice([{ value: 'same', label: t('reading.merge.withThem', { name }) }, { value: 'all', label: t('reading.merge.withAnyone') }], { label: t('reading.merge.who'), onChoose: (value) => (who.press(value), ask({ same: value === 'same' })) });
  who.press('same');
  ask({});
  const search = SearchField({ label: t('reading.merge.search'), clearLabel: t('mailbox.searchClear'), onSearch: (typed) => ask({ typed }) });
  return { fields: [Block(who.element), Block(search), Block(found.element)], chosen: () => chosen };
}

/** The dialog that has the conversation open take another: MergeThreads once confirmed, then `done` says it, with SeparateThread to take it back. */
async function mergeDialog(thread: number, first: EmailSummary, done: Done): Promise<void> {
  const they = await theyOf(first);
  const { fields, chosen } = offered({ thread, mailbox: first.mailbox, they: they.address }, they.name || they.address);
  const answer: { merged?: ThreadsMerged } = {};
  const submit = async (): Promise<string | null> =>
    chosen() ? run(mergeThreads, first.id, [chosen()]).then((merged) => ((answer.merged = merged), null), messageOf) : t('reading.merge.chooseOne');
  const merged = await formDialog({ title: t('reading.merge.title'), confirmLabel: t('reading.merge.confirm'), cancelLabel: t('common.cancel'), fields: [Block(Text({ muted: true }, t('reading.merge.text'))), fields], submit });
  if (!merged || !answer.merged) return;
  const { said, undo } = mergeSaid(answer.merged, 2, first.id);
  done(said, undo);
}

/** What the menu of the newest email received offers of the whole conversation: to merge another into it; and, once some were, to separate them. */
export function mergeChoices(thread: number, { emails }: Pick<Shown, 'emails'>, done: Done): MenuChoice[] {
  const first = firstOf(emails);
  const separate = guard(() => run(separateThread, first.id).then(() => done(t('reading.merge.separated'))));
  return [
    { label: t('reading.merge.with'), icon: 'merge', onPick: guard(() => mergeDialog(thread, first, done)) },
    ...(emails.some((e) => e.merged) ? [{ label: t('reading.merge.separate'), icon: 'split' as const, onPick: separate }] : []),
  ];
}
