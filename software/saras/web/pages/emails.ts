// The threads of a box, as a list searched as one types, with the one being read beside it. A
// board shows its own the same way, and there some are ticked to act on them at once.

import type { ThreadSummary, View } from '../../shared/email.ts';
import type { Mailbox } from '../../shared/mailbox.ts';
import type { Prompt } from '../../shared/prompt.ts';
import { readMailboxes } from '../api/mailboxes.ts';
import { readThreads } from '../api/threads.ts';
import { readPrompts } from '../api/prompts.ts';
import { t } from '../i18n.ts';
import { fmtDate, fmtWhen } from '../i18n/dates.ts';
import { guard } from './actions.ts';
import type { ListOnScreen } from './boxes.ts';
import { chipFor } from './attribute-values.ts';
import { anyTicked, selectionActions, selectedLabel, selectionBar, selectAllOffer, ticksOf, toggle } from './email-selection.ts';
import type { Listed } from './email-selection.ts';
import { emptyList, fetchButton, lastFetchOf, searchField, searchScope } from './email-list-parts.ts';
import { showAt, threadDetail } from './thread-reading.ts';
import type { After } from './thread-reading.ts';
import { showPage } from '../navigation.ts';
import { shell } from './shell.ts';
import { session } from '../session.ts';
import { Badge } from '../ui/atoms/badge.ts';
import type { IconName } from '../ui/atoms/icon.ts';
import { Slot } from '../ui/atoms/slot.ts';
import type { Child } from '../ui/dom.ts';
import { EmailListItem, TickableEmailListItem } from '../ui/molecules/email-list-item.ts';
import type { EmailListEntry } from '../ui/molecules/email-list-item.ts';
import { EmptyState } from '../ui/molecules/empty-state.ts';
import { Actions } from '../ui/molecules/form.ts';
import { MailboxView } from '../ui/organisms/mailbox.ts';

/** A list on screen: a box, or a board, as searched. */
export interface EmailsShown {
  title: string;
  icon: IconName;
  view: View;
  /** Its lines: the threads of the view, as searched. */
  emails: ThreadSummary[];
  /** How many threads the view holds, unsearched: those of the box, or of the board. */
  total: number;
  /** The address of the list, as searched, and of one of its threads open beside it. */
  listHref(search: string): string;
  hrefOf(threadId: number, search: string): string;
  /** The lines of the view, as searched. */
  load(search: string): Promise<EmailsShown['emails']>;
  /** What the list says when it is empty. */
  emptyText: string;
  /** What the list is for, said in the reading pane while no email is open. */
  about?: string;
  /** Controls of this list, after the fetch button. */
  actions?: Child;
  /** Whether its lines can be ticked to act on several at once: those of a board are, each thread named by the latest email it received. */
  selectable?: boolean;
  /** What the reading pane shows of the thread selected, when one is; `after` is what follows a move or a reply there. */
  detail?: (prompts: Prompt[], after: After) => Promise<Child>;
  selectedId: number | null;
}

/** The values a thread has for the organisation's own attributes, each as a small chip. */
export const valuesOf = (e: ThreadSummary): Child => session.attributes.filter((a) => !a.system).map((a) => chipFor(a, e.attributes[a.key]?.value, true));

/** One thread of the list: who and when, what about, and what to know first; the words searched marked. */
const entryOf = (e: EmailsShown['emails'][number], shown: EmailsShown): EmailListEntry => ({
    from: e.fromName || e.fromAddr,
    date: fmtDate(e.date),
    subject: e.subject || t('mailbox.noSubject'),
    snippet: e.snippet,
    ours: e.lastIsOurs ? t('mailbox.thread.ours') : undefined,
    current: e.id === shown.selectedId,
    onClick: () => (location.hash = shown.hrefOf(e.id, shown.view.search ?? '')),
    marks: (shown.view.search ?? '').split(/\s+/).filter(Boolean),
    tags: [
      e.replyMode === 'draft' && Badge(t('mailbox.draft'), 'neutral'),
      e.messages > 1 && Badge(String(e.messages), 'neutral', t('mailbox.thread.count', { count: e.messages })),
      valuesOf(e),
    ],
    // In a shared mailbox, say which: several may be shown together.
    shared: e.shared ? { label: e.mailbox.split('@')[0] ?? e.mailbox, title: e.mailbox } : undefined,
});

/** The list's places that change without the rest: the count, what is ticked, the threads, and the reading pane while none is open. */
const slots = () => ({ count: Slot(), scope: Slot(), bar: Slot(), items: Slot(), idle: Slot() });

/** The count beside the title: of the view, or of what is found in it. */
const countOf = (shown: EmailsShown): Child => (shown.view.search ? t('mailbox.found', { count: shown.emails.length, total: shown.total }) : shown.total || null);

/** Shows the threads, what is ticked, and the reading pane while none is open, as they now are. A thread is ticked by the latest email it received: a selection names emails. */
function redraw(shown: EmailsShown, places: ReturnType<typeof slots>, mailboxes: Mailbox[]): void {
  const listed: Listed = { view: shown.view, ids: shown.emails.map((e) => e.emailId), total: shown.view.search ? null : shown.total, redraw: () => redraw(shown, places, mailboxes) };
  const own = ticksOf(shown.view);
  const tick = (e: ThreadSummary, index: number) => ({ checked: own.all || own.ids.has(e.emailId), label: t('mailbox.selection.tick'), shown: anyTicked(shown.view), onToggle: (range: boolean) => toggle(listed, index, range) });
  const line = (e: ThreadSummary, index: number) => (shown.selectable === false ? EmailListItem(entryOf(e, shown)) : TickableEmailListItem(entryOf(e, shown), tick(e, index)));
  places.count.show(countOf(shown));
  places.scope.show(searchScope(shown));
  places.bar.show(shown.selectable === false ? null : selectionBar(listed));
  places.items.show(shown.emails.length ? shown.emails.map(line) : emptyList(shown, mailboxes));
  places.idle.show(anyTicked(shown.view)
    ? EmptyState(t('mailbox.selection.pane'), { icon: 'check', title: selectedLabel(listed), action: [Actions(selectionActions(listed)), selectAllOffer(listed)] })
    : idlePane(shown));
}

/** The reading pane while no thread is open or ticked: how many there are and to open one; further down, what the list is for. */
function idlePane({ emails, about, icon, title }: EmailsShown): Child {
  const question = t('mailbox.whatIs', { name: title });
  if (!emails.length) return about ? EmptyState(about, { title: question }) : null;
  return EmptyState(t('mailbox.select'), { icon, title: t('mailbox.count', { count: emails.length }), about: about ? { title: question, text: about } : undefined });
}

/** The last search asked: an answer to an earlier one, come late, is dropped. */
let asked = 0;

/** The list as searched now: its address changes without the page being shown again, and its threads are read again. */
async function searched(shown: EmailsShown, text: string, redrawn: () => void): Promise<void> {
  const mine = (asked += 1);
  history.replaceState(null, '', shown.listHref(text));
  const emails = await shown.load(text);
  if (mine !== asked) return;
  Object.assign(shown, { view: { ...shown.view, search: text }, emails });
  redrawn();
}

/** The address of the thread after the one open, in the list as it is shown now; of the list alone, when the one open is its last. */
function nextIn(shown: EmailsShown): string {
  const next = shown.emails[shown.emails.findIndex((e) => e.id === shown.selectedId) + 1];
  return next ? shown.hrefOf(next.id, shown.view.search ?? '') : shown.listHref(shown.view.search ?? '');
}

/** In a list, a thread moved gives way to the next one, which the reader goes on with; one replied to stays open. */
const afterIn = (shown: EmailsShown): After => ({ moved: () => showAt(nextIn(shown)), replied: showPage });

/** Shows a list of threads, with the one selected open beside it. Searching and ticking change the list only: a thread open, a reply being written, stay as they are. */
export async function showEmails(shown: EmailsShown, prompts: Prompt[], mailboxes: Mailbox[]): Promise<void> {
  const lastFetch = lastFetchOf(mailboxes);
  const here = (): string => shown.listHref(shown.view.search ?? '');
  const detail = shown.detail ? await shown.detail(prompts, afterIn(shown)) : null;
  const places = slots();
  const search = searchField(shown.view.search ?? '', (text) => void searched(shown, text, () => redraw(shown, places, mailboxes)));
  shell(MailboxView({
    place: here,
    title: shown.title,
    count: places.count.element,
    meta: lastFetch ? t('mailbox.fetchedAt', { time: fmtWhen(lastFetch) }) : undefined,
    action: [fetchButton(mailboxes), shown.actions],
    tools: [search, places.scope.element, places.bar.element],
    empty: null, backHref: here(), backLabel: t('mailbox.back'),
    idle: places.idle.element,
    detail,
    items: [places.items.element],
  }));
  redraw(shown, places, mailboxes);
}

/** The emails unfolded, as the address says them: a list of numbers, comma-separated. */
export const openedOf = (value: string | null): number[] | null => (value === null ? null : value.split(',').map(Number).filter((id) => Number.isInteger(id) && id > 0));

/** What an address says after its `?`: what is searched, and the emails unfolded of the thread open; `more` first. */
export const queryOf = (search: string, opened: number[] | null = null, more: Record<string, string> = {}): string => {
  const params = new URLSearchParams(more);
  if (search) params.set('search', search);
  if (opened) params.set('open', opened.join(','));
  const query = params.toString();
  return query ? `?${query}` : '';
};

/** The address of a box, as searched; of one of its threads; and of the emails of that thread unfolded. */
const boxHref = (box: ListOnScreen, search: string, threadId?: number, opened: number[] | null = null): string =>
  `#/${box.path}${threadId ? `/${threadId}` : ''}${queryOf(search, opened)}`;

/** A box of threads: each line is a thread; its reading pane lists its emails, those unfolded in the address, else the latest. */
export const emailsPage = guard(async (box: ListOnScreen, threadId: number | null, search: string, opened: number[] | null) => {
  const [{ threads, counts }, prompts, mailboxes] = await Promise.all([readThreads(box.id, search), readPrompts(), readMailboxes()]);
  session.counts = counts;
  const total = box.id === 'all' ? Object.values(counts).reduce((sum, n) => sum + n, 0) : counts[box.id];
  await showEmails({
    title: t(box.label), icon: box.icon, view: { box: box.id, search }, emails: threads, total,
    listHref: (text) => boxHref(box, text), hrefOf: (id, text) => boxHref(box, text, id),
    load: async (text) => (await readThreads(box.id, text)).threads,
    emptyText: t(box.empty), about: box.about && t(box.about), selectedId: threadId, selectable: false,
    detail: threadId ? (prompts, after) => threadDetail(threadId, opened, prompts, (ids) => boxHref(box, search, threadId, ids), after) : undefined,
  }, prompts, mailboxes);
});
