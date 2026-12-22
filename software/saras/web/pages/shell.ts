// The frame of every signed-in screen: the process and the boards the workflow gives for its steps, those the member kept, the configuration pages,
// who is signed in and the way out. On a phone, the page that leads to everything that is not a box.

import { processAsList } from './process-shown.ts';
import { changedSince, forgetLooked, highlighting, sinceControl } from './since.ts';
import { forgetScope } from './filters-kept.ts';
import { signOut } from '../api/access.ts';
import { arrangeBoards } from '../api/boards.ts';
import { t } from '../i18n.ts';
import { home, route, showPage, start } from '../navigation.ts';
import { ActionButton, messageOf, notice, notify } from './actions.ts';
import { composingAt, originAt } from './board-addresses.ts';
import { boardKept, boardOfEveryStep, boardPart, boardsOfWorkflow, hrefOf } from './boards-on-screen.ts';
import { justStartedTip } from './just-started.ts';
import { closeMenu, isUnfolded, menuClosed, unfold } from './menu-folded.ts';
import type { MenuChoice } from '../ui/molecules/menu.ts';
import type { Board } from '../../shared/board.ts';
import type { BoardOnScreen } from './boards-on-screen.ts';
import { sameOrigin } from '../../shared/board-definition.ts';
import { STEPS } from '../../shared/workflow.ts';
import { called } from './people.ts';
import { showScreen } from './screen.ts';
import { isAdmin, isOperator, me, refreshBoards, session } from '../session.ts';
import type { ButtonOptions } from '../ui/atoms/button.ts';
import type { IconName } from '../ui/atoms/icon.ts';
import type { Child } from '../ui/dom.ts';
import { NavFolder, NavItem } from '../ui/molecules/nav-item.ts';
import type { NavAction, NavEntry } from '../ui/molecules/nav-item.ts';
import { Sortable } from '../ui/molecules/sortable.ts';
import { AppShell } from '../ui/organisms/app-shell.ts';
import { NavPage } from '../ui/organisms/nav-page.ts';
import { run } from '../operation.ts';

/** `label` is a translation key. */
const CONFIGURATION: { path: string; label: string; icon: IconName; admin?: boolean; operator?: boolean }[] = [
  // Properties first, and where the configuration opens: they come before the rules and writing,
  // and which prompt is suggested depends on them.
  { path: 'attributes', label: 'nav.attributes', icon: 'list', admin: true },
  // What sorts without us, which every member reads: a line is theirs to write from a conversation to sort.
  { path: 'rules', label: 'nav.rules', icon: 'play' },
  { path: 'prompts', label: 'nav.prompts', icon: 'file-text', admin: true },
  // Connected once, then seldom visited: after what is changed day to day.
  { path: 'mailboxes', label: 'nav.mailboxes', icon: 'plug' },
  { path: 'members', label: 'nav.members', icon: 'users', admin: true },
  { path: 'settings', label: 'nav.settings', icon: 'settings' },
  { path: 'admin', label: 'nav.administration', icon: 'shield-check', operator: true },
];

/**
 * ArrangeBoards: the menu shows the new order already, and the server is told. Refused, the
 * menu is put back as the server has it.
 */
async function arrange(ids: number[]): Promise<void> {
  session.boards = ids.flatMap((id) => session.boards.find((b) => b.id === id) ?? []);
  try {
    await run(arrangeBoards, ids);
  } catch (e) {
    notify(messageOf(e), true);
    await refreshBoards();
    showPage();
  }
}

/** How many threads of a board changed, as its entry of the menu says while what changed is highlighted, since the moment every board highlights from. */
function changedOn({ definition, kept }: BoardOnScreen): number | undefined {
  if (kept) return highlighting() ? kept.changed : undefined;
  return 'step' in definition.origin && definition.origin.step !== 'all' && changedSince() ? (session.changed?.[definition.origin.step] ?? 0) : undefined;
}

/** An entry of the menu for a board. */
const entryOf = (board: BoardOnScreen): NavEntry =>
  ({ href: hrefOf(board), label: board.label ?? board.title, icon: board.icon, tone: board.tone, absent: board.absent, count: board.count, current: sameOrigin(originAt(route()), board.definition.origin), changed: changedOn(board) });

/** The entry of a board a member kept; of one that splits, with its sub-boards under it, while it is open (decision 0117). */
function boardEntry(board: Board): HTMLElement {
  const entry = entryOf(boardKept(board));
  if (!board.split || !board.parts?.length) return NavItem(entry);
  const parts = (board.parts ?? []).map((part) => entryOf(boardPart(board, part)));
  const open = isUnfolded(board.id);
  return NavFolder({ entry, parts, open, toggleLabel: t(open ? 'nav.foldBoard' : 'nav.unfoldBoard'), onToggle: (now) => { unfold(board.id, now); showPage(); } });
}

/** Where the menu keeps whether All conversations is open: no board a member keeps has this number. */
const EVERY_STEP = 0;

/**
 * All conversations, the first of the boards, as a board that splits does (decision 0117): its steps are its sub-boards. Its entry has a name of its own,
 * which may be shorter than its title, and no number: its steps say theirs.
 */
function everyStepEntry(): HTMLElement {
  const entry = { ...entryOf(boardOfEveryStep(session.counts, processAsList() ? 'list' : 'kanban')), label: t('nav.processEntry'), count: undefined };
  const open = isUnfolded(EVERY_STEP);
  return NavFolder({ entry, parts: boardsOfWorkflow().map(entryOf), open, toggleLabel: t(open ? 'nav.foldBoard' : 'nav.unfoldBoard'), onToggle: (now) => { unfold(EVERY_STEP, now); showPage(); } });
}

/** All conversations, then the boards the member kept, which they put in order by dragging them, then the entry that makes a new one. */
function boardEntries(): Child[] {
  const { page, part } = route();
  const boards = session.boards.map((board) => ({ key: board.id, node: boardEntry(board) }));
  return [everyStepEntry(), Sortable(boards, (ids) => void arrange(ids)), NavItem({ href: '#/boards/new', label: t('nav.newBoard'), icon: 'plus', current: page === 'boards' && part === 'new' })];
}

/** Whether a board is that of a step where a thread rests, solved or put away: nobody's turn. */
const rests = ({ definition: { origin } }: BoardOnScreen): boolean => 'step' in origin && STEPS.some((step) => step.key === origin.step && (step.kind === 'done' || step.kind === 'sink'));
/** The entries of the steps: those where a thread waits for somebody, or those where it rests. */
const stepEntries = (resting: boolean): NavEntry[] => boardsOfWorkflow().filter((board) => rests(board) === resting).map(entryOf);

const pagesOfUser = () => CONFIGURATION.filter((p) => (!p.admin || isAdmin()) && (!p.operator || isOperator()));
/** Signs out, and shows the page of who signs in. */
async function signingOut(): Promise<void> {
  await run(signOut);
  forgetLooked();
  forgetScope();
  location.hash = '';
  await start();
}

/** The menu of who is signed in: the configuration, choosing another organisation where they are a member of several, and signing out. */
function accountChoices(): MenuChoice[] {
  const go = (href: string) => () => void (location.hash = href);
  return [
    { label: t('nav.configuration'), icon: 'settings', onPick: go(configurationHref()) },
    ...(me().organizations.length > 1 ? [{ label: t('nav.chooseOrganization'), icon: 'arrow-right' as IconName, onPick: go('#/settings/organisations') }] : []),
    { label: t('nav.signOut'), icon: 'log-out', weight: 'quiet', onPick: () => void signingOut().catch((e) => notify(messageOf(e), true)) },
  ];
}

/** Where the configuration opens: on its first page, Properties (Sorting rules for a member who is not an administrator). */
const configurationHref = (): string => `#/${pagesOfUser()[0]!.path}`;

/** On a phone, the way back from a page of the configuration: the page of More that lists them all. */
export const toConfiguration = (): { label: string; href: string } => ({ label: t('nav.backToConfiguration'), href: '#/more/configuration' });

/** On a page of the configuration, what the bar holds instead of the boards: its pages. */
const configurationEntries = (current: string): HTMLElement[] =>
  pagesOfUser().map((p) => NavItem({ href: `#/${p.path}`, label: t(p.label), icon: p.icon, current: current === p.path }));

/** On a page of the configuration, in the place of New email: the way back to the boards, as a button. */
const backToBoards = (): NavAction & { quiet: boolean } => ({ label: t('nav.backToBoards'), icon: 'chevron-left', quiet: true, onClick: () => void (location.hash = `#/${home()}`) });

export const signOutButton = (options: ButtonOptions): HTMLButtonElement => ActionButton(t('nav.signOut'), '…', signingOut, options);

/**
 * New email: a button, not a screen. It opens the new email over the board the member is looking at, which says what it begins with
 * (decision 0075); from a page that is no board, over the one the application opens on.
 */
const newEmail = (): NavAction => ({ label: t('nav.newEmail'), icon: 'pen-line', onClick: () => void (location.hash = composingAt(route(), originAt({ page: home(), id: null })!)) });

/** Shows `content` inside the frame, with the entry of the current page marked. */
export function shell(content: Child): void {
  const current = route().page;
  const pages = pagesOfUser();
  const configuring = pages.some((p) => p.path === current);
  showScreen(
    AppShell({
      brand: session.brand, since: sinceControl(),
      compose: configuring ? backToBoards() : newEmail(),
      // On a small screen, the bar: the steps where it is somebody's turn. A large one shows them under All conversations, among the boards.
      process: { entry: { ...entryOf(boardOfEveryStep(session.counts, processAsList() ? 'list' : 'kanban')), label: t('nav.processEntry'), count: undefined }, steps: stepEntries(false), resting: stepEntries(true) },
      boards: { items: configuring ? configurationEntries(current) : boardEntries() },
      // On a phone the steps where somebody's turn it is fill the bar: this entry leads to everything else, a new email and every step included.
      more: { href: '#/more', label: t('nav.more'), icon: 'ellipsis', current: current === 'more' || configuring || stepEntries(true).some((entry) => entry.current) },
      fold: { closed: menuClosed(), labels: { close: t('nav.closeMenu'), open: t('nav.openMenu') }, onToggle: closeMenu },
      user: { name: called(me().name, me().email), organization: me().organization.name, label: t('nav.account'), choices: accountChoices(), current: configuring },
      tip: justStartedTip(configurationHref()), notice: notice.element,
    }, content),
  );
}

/** On a phone, the menu as a page: who is signed in, with the way out; New email; the boards, then the entry of the configuration, whose page lists its pages. */
export function morePage(part = ''): void {
  const configuring = part === 'configuration';
  const items = configuring ? configurationEntries('') : [...boardEntries(), NavItem({ href: '#/more/configuration', label: t('nav.configuration'), icon: 'settings' })];
  shell(NavPage({
    user: { name: called(me().name, me().email), organization: me().organization.name },
    logout: signOutButton({ variant: 'ghost', icon: 'log-out', iconOnly: true }),
    compose: configuring ? { ...backToBoards(), onClick: () => void (location.hash = '#/more') } : newEmail(),
    items,
  }));
}
