// The frame of every signed-in screen: the process and the boards the workflow gives for its steps, those the member kept, the configuration pages,
// who is signed in and the way out. On a phone, the page that leads to everything that is not a box.

import { processAsList } from './process-shown.ts';
import { changedSince, forgetLooked, highlighting, sinceControl } from './since.ts';
import { signOut } from '../api/access.ts';
import { arrangeBoards } from '../api/boards.ts';
import { t } from '../i18n.ts';
import { home, route, showPage, start } from '../navigation.ts';
import { ActionButton, messageOf, toast } from './actions.ts';
import { composingAt, originAt } from './board-addresses.ts';
import { boardKept, boardOfEveryStep, boardPart, boardsOfWorkflow, hrefOf } from './boards-on-screen.ts';
import { isUnfolded, unfold } from './boards-folded.ts';
import type { Board } from '../../shared/board.ts';
import type { BoardOnScreen } from './boards-on-screen.ts';
import { sameOrigin } from '../../shared/board-definition.ts';
import { STEPS } from '../../shared/workflow.ts';
import { called } from './people.ts';
import { showScreen } from './screen.ts';
import { isAdmin, isOperator, me, refreshBoards, session } from '../session.ts';
import { Button } from '../ui/atoms/button.ts';
import type { ButtonOptions } from '../ui/atoms/button.ts';
import type { IconName } from '../ui/atoms/icon.ts';
import type { Child } from '../ui/dom.ts';
import { Card } from '../ui/molecules/card.ts';
import { NavFolder, NavItem } from '../ui/molecules/nav-item.ts';
import type { NavAction, NavEntry } from '../ui/molecules/nav-item.ts';
import { PageHeader } from '../ui/molecules/page-header.ts';
import { Sortable } from '../ui/molecules/sortable.ts';
import { AppShell } from '../ui/organisms/app-shell.ts';
import { Page } from '../ui/organisms/page.ts';
import { run } from '../operation.ts';

/** `label` is a translation key. */
const CONFIGURATION: { path: string; label: string; icon: IconName; admin?: boolean; operator?: boolean }[] = [
  { path: 'mailboxes', label: 'nav.mailboxes', icon: 'plug' },
  // Attributes first: sorting comes before writing, and which prompt is suggested depends on it.
  { path: 'attributes', label: 'nav.attributes', icon: 'list', admin: true },
  // What sorts without us, which every member reads: a line is theirs to write from a conversation to sort.
  { path: 'rules', label: 'nav.rules', icon: 'play' },
  { path: 'prompts', label: 'nav.prompts', icon: 'file-text', admin: true },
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
    toast(messageOf(e), true);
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
  ({ href: hrefOf(board), label: board.label ?? board.title, icon: board.icon, tone: board.tone, count: board.count, current: sameOrigin(originAt(route()), board.definition.origin), changed: changedOn(board) });

/** The entry of a board a member kept; of one that splits, with its sub-boards under it, while it is open (decision 0117). */
function boardEntry(board: Board): HTMLElement {
  const entry = entryOf(boardKept(board));
  if (!board.split || !board.parts?.length) return NavItem(entry);
  const parts = (board.parts ?? []).map((part) => entryOf(boardPart(board, part)));
  const open = isUnfolded(board.id);
  return NavFolder({ entry, parts, open, toggleLabel: t(open ? 'nav.foldBoard' : 'nav.unfoldBoard'), onToggle: (now) => { unfold(board.id, now); showPage(); } });
}

/** The boards the member kept, which they put in order by dragging them, then the entry that makes a new one. */
function boardEntries(): Child[] {
  const { page, part } = route();
  const boards = session.boards.map((board) => ({ key: board.id, node: boardEntry(board) }));
  return [Sortable(boards, (ids) => void arrange(ids)), NavItem({ href: '#/boards/new', label: t('nav.newBoard'), icon: 'plus', current: page === 'boards' && part === 'new' })];
}

/** Whether a board is that of a step where a thread rests, solved or put away: nobody's turn. */
const rests = ({ definition: { origin } }: BoardOnScreen): boolean => 'step' in origin && STEPS.some((step) => step.key === origin.step && (step.kind === 'done' || step.kind === 'sink'));
/** The entries of the steps: those where a thread waits for somebody, or those where it rests. */
const stepEntries = (resting: boolean): NavEntry[] => boardsOfWorkflow().filter((board) => rests(board) === resting).map(entryOf);

const pagesOfUser = () => CONFIGURATION.filter((p) => (!p.admin || isAdmin()) && (!p.operator || isOperator()));
const signOutButton = (options: ButtonOptions): HTMLButtonElement => ActionButton(t('nav.signOut'), '…', async () => {
  await run(signOut);
  forgetLooked();
  location.hash = '';
  await start();
}, options);

/**
 * New email: a button, not a screen. It opens the new email over the board the member is looking at, which says what it begins with
 * (decision 0075); from a page that is no board, over the one the application opens on.
 */
const newEmail = (): NavAction => ({ label: t('nav.newEmail'), icon: 'pen-line', onClick: () => void (location.hash = composingAt(route(), originAt({ page: home(), id: null })!)) });

/** Shows `content` inside the frame, with the entry of the current page marked. */
export function shell(content: Child): void {
  const current = route().page;
  const item = (path: string, label: string, icon: IconName) => ({ href: `#/${path}`, label, icon, current: current === path });
  const pages = pagesOfUser();
  showScreen(
    AppShell({
      brand: session.brand, since: sinceControl(),
      compose: newEmail(),
      // The process says how many threads no step holds: its steps do, each for itself. Its entry has a name of its own, which may be
      // shorter than its title: the menu has less room than the head of the kanban.
      process: { entry: { ...entryOf(boardOfEveryStep(session.counts, processAsList() ? 'list' : 'kanban')), label: t('nav.processEntry'), count: undefined }, steps: stepEntries(false), resting: stepEntries(true) },
      boards: { title: t('nav.boards'), items: boardEntries() },
      pages: { title: t('nav.configuration'), items: pages.map((p) => item(p.path, t(p.label), p.icon)) },
      // On a phone the steps where somebody's turn it is fill the bar: this entry leads to everything else, a new email and every step included.
      more: { href: '#/more', label: t('nav.more'), icon: 'ellipsis', current: current === 'more' || pages.some((p) => p.path === current) || stepEntries(true).some((entry) => entry.current) },
      user: { name: called(me().name, me().email), organization: me().organization.name, choose: me().organizations.length > 1 ? '#/settings/organisations' : undefined },
      logout: signOutButton({ variant: 'ghost', icon: 'log-out', iconOnly: true }),
    }, content),
  );
}

/** On a phone: the configuration pages, who is signed in, and the way out. */
export function morePage(): void {
  shell(
    Page(
      PageHeader({ title: called(me().name, me().email), intro: me().organization.name }, Button(newEmail().label, { variant: 'primary', icon: newEmail().icon, onClick: newEmail().onClick })),
      Card({}, boardsOfWorkflow().map(entryOf).map(NavItem)),
      Card({ title: t('nav.boards') }, boardEntries()),
      Card({}, pagesOfUser().map((p) => NavItem({ href: `#/${p.path}`, label: t(p.label), icon: p.icon }))),
      signOutButton({ icon: 'log-out' }),
    ),
  );
}
