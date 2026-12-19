// What a board has around its threads, as a list or as a kanban: the fetch button and its menu, which leads to its
// definition, and fetches in its place on a small screen; and, as a list, the search, folded behind its button, what it
// says when empty, and the way from the board of a step, searched, to every step.

import type { View } from '../../shared/email.ts';
import type { Mailbox } from '../../shared/mailbox.ts';
import { problemText } from '../api.ts';
import { fetchMailbox } from '../api/mailboxes.ts';
import { t } from '../i18n.ts';
import { fmtWhen } from '../i18n/dates.ts';
import { showPage } from '../navigation.ts';
import { ActionButton, notice, notify } from './actions.ts';
import { boardHref, editHref } from './board-addresses.ts';
import type { BoardOnScreen } from './boards-on-screen.ts';
import { keepingChoices } from './filter-keeping.ts';
import { sayFetched } from './what-was-fetched.ts';
import { ButtonLink } from '../ui/atoms/button.ts';
import type { IconName } from '../ui/atoms/icon.ts';
import type { Child } from '../ui/dom.ts';
import { EmptyState } from '../ui/molecules/empty-state.ts';
import { ActionsMenu } from '../ui/molecules/menu.ts';
import type { MenuChoice } from '../ui/molecules/menu.ts';
import { WideOnly } from '../ui/atoms/wide-only.ts';
import { FoldedSearchField, SearchScope } from '../ui/molecules/search-field.ts';
import type { FoldedSearch } from '../ui/molecules/search-field.ts';
import { run } from '../operation.ts';

/** FetchMailbox, for every mailbox in turn: says what came in, or what went wrong where. */
async function fetchMailboxes(mailboxes: Mailbox[]): Promise<void> {
  if (!mailboxes.length) return void (location.hash = '#/mailboxes');
  const all: { fetched: number; toCome: number; oldest: string | null } = { fetched: 0, toCome: 0, oldest: null };
  const errors: string[] = [];
  for (const a of mailboxes) {
    const r = await run(fetchMailbox, a.id);
    all.fetched += r.fetched;
    all.toCome += r.toCome;
    if (r.oldest && (!all.oldest || r.oldest < all.oldest)) all.oldest = r.oldest;
    if (r.error) errors.push(t('mailbox.accountError', { account: a.email, error: problemText(r.error) }));
  }
  if (errors.length) notify(errors.join(' — '), true);
  else sayFetched(all);
  showPage();
}

/**
 * The button that fetches mail, on a wide screen: a small screen has it in the menu of the board. Where its board does not say beside its title
 * when mail was last fetched (a list), it says it.
 */
export const fetchButton = (mailboxes: Mailbox[], saysWhen = false): HTMLSpanElement =>
  WideOnly(ActionButton(t('mailbox.refresh'), t('mailbox.refreshing'), () => fetchMailboxes(mailboxes), {
    variant: 'ghost', icon: 'refresh-cw', iconOnly: true, title: (saysWhen && fetchedSaid(mailboxes)) || t('mailbox.refreshTitle'),
  }));

/** Fetching mail, as the menu of a board offers it on a small screen, whose head has no room for its button: it says when mail was last fetched. */
const fetchChoice = (mailboxes: Mailbox[]): MenuChoice => ({
  label: t('boards.menuFetch'), icon: 'refresh-cw', hint: fetchedSaid(mailboxes), smallScreen: true,
  onPick: () => void (notice.show({ icon: 'refresh-cw', said: t('mailbox.refreshing') }), fetchMailboxes(mailboxes)),
});

/** Where a small screen shows since when only once a moment is chosen, the choice of the menu that opens it before: it presses its button, out of sight. */
const openersOf = ([since]: HTMLElement[]): MenuChoice[] => (since ? [
  { label: t('boards.menuSince'), icon: 'history', smallScreen: true, onPick: () => since.querySelector('button')?.click() },
] : []);

/**
 * The menu of a board after fetching, however it is shown, for what is done to it now and then. First, on a small screen only, what a wide
 * one has in its head: fetching mail, and on a list what highlights, `hidden` (since when). Then, after a hairline, what is done to the board,
 * on a wide screen as on a phone: the way to its definition, where it has one a member keeps, for who manages it; last, as they come and go,
 * the ways to keep what the member filters it on (filter-keeping.ts), so that the others keep their place. On a wide screen, nothing where there is none.
 */
export function boardMenu(board: BoardOnScreen, mailboxes: Mailbox[], hidden: HTMLElement[] = []): HTMLSpanElement {
  const href = editHref(board.definition.origin);
  const edit: MenuChoice[] = board.canManage && href ? [{ label: t('boards.edit'), icon: 'pencil', onPick: () => void (location.hash = href) }] : [];
  const wide = [...edit, ...keepingChoices(board)];
  const head = [fetchChoice(mailboxes), ...openersOf(hidden)];
  if (wide.length) head[head.length - 1]!.endsGroup = true;
  return ActionsMenu(t('boards.more'), [...head, ...wide], { size: 'medium', smallScreen: !wide.length });
}

/** When mail was last fetched, whichever mailbox it was. */
export const lastFetchOf = (mailboxes: Mailbox[]): string | undefined => mailboxes.map((a) => a.lastSyncAt ?? '').filter(Boolean).sort().pop();

/** That, said beside the title of a list; nothing before mail was ever fetched. */
export function fetchedSaid(mailboxes: Mailbox[]): string | undefined {
  const last = lastFetchOf(mailboxes);
  return last ? t('mailbox.fetchedAt', { time: fmtWhen(last) }) : undefined;
}

/** What the list shows when it is empty: that nothing matches what is searched; or, with no mailbox connected yet, where one is connected. */
export function emptyList({ emptyText, icon, view }: { emptyText: string; icon: IconName; view: View }, mailboxes: Mailbox[]): HTMLDivElement {
  if (view.search) return EmptyState(t('mailbox.noneFound', { search: view.search }), { icon: 'search' });
  return EmptyState(emptyText, { icon, action: !mailboxes.length && ButtonLink(t('nav.mailboxes'), { href: '#/mailboxes', variant: 'primary' }) });
}

/** Under the field, while a list is searched: where, and from the board of a step, the way to the same search among every step. */
export function searchScope({ view, title }: { view: View; title: string }): Child {
  if (!view.search) return null;
  const everywhere = view.box && view.box !== 'all' && ButtonLink(t('mailbox.searchEverywhere'), { href: boardHref({ step: 'all' }, view.search), variant: 'link' });
  return SearchScope(t('mailbox.searchedIn', { list: title }), everywhere);
}

/** The search of the list on screen, which "/" opens from anywhere but a field. */
let current: FoldedSearch | null = null;
document.addEventListener('keydown', (event) => {
  const target = event.target as HTMLElement;
  if (event.key !== '/' || !current?.button.isConnected || target.closest('input, textarea, select, [contenteditable]')) return;
  event.preventDefault();
  current.open();
});

/** Whether the next search field shown takes the keyboard: a search typed on a kanban goes on in the list it leads to. */
let carried = false;

/** The search of a list, folded behind its button until it is pressed, or while nothing is searched: the button beside the title, the field under it. */
export function searchField(value: string, onSearch: (text: string) => void): FoldedSearch {
  const field = FoldedSearchField({ label: t('mailbox.searchLabel'), clearLabel: t('mailbox.searchClear'), value, onSearch });
  current = field;
  if (carried) setTimeout(() => void (field.open(), field.field.querySelector('input')?.setSelectionRange(value.length, value.length)));
  carried = false;
  return field;
}

/** The search of a kanban, which is not searched: what is typed leads to the list of every step, as searched, the keyboard still in its field (decision 0110). */
export const kanbanSearch = (searched: (text: string) => string): FoldedSearch =>
  searchField('', (text) => void (text && ((carried = true), (location.hash = searched(text)))));
