// The application's entry: it starts it, and shows the page of each address. The pages are in
// ./pages, one file per thing a person does. They hold behaviour only: every element on screen
// comes from the design system in ./ui (atoms, molecules, organisms) and every word from the
// translation files, through t() and tRich(). Tests enforce both.

import { isOffline, isSignedOut } from './api.ts';
import { chooseLanguage, readMe } from './api/settings.ts';
import { initI18n, knowing, language, t } from './i18n.ts';
import type { Profile } from '../shared/member.ts';
import { forgetAhead } from './ahead.ts';
import { keepInterface } from './installed.ts';
import { forget } from './kept.ts';
import { home, invitationToken, passwordResetToken, route, wireNavigation } from './navigation.ts';
import { attributesPage } from './pages/attributes.ts';
import { boardPage } from './pages/board-page.ts';
import { editAttributePage } from './pages/edit-attribute.ts';
import { editBoardPage } from './pages/edit-board.ts';
import { newPasswordPage } from './pages/lost-password.ts';
import { invitationPage } from './pages/accepting-invitation.ts';
import { cameBack, leftTheBoard } from './pages/coming-back.ts';
import { draftSettled } from './pages/keeping-a-draft.ts';
import { messageOf, notify } from './pages/actions.ts';
import { composingAt, openAt, originAt } from './pages/board-addresses.ts';
import { firstPromptPage } from './pages/getting-started/first-prompt.ts';
import { organisationKeyPage } from './pages/getting-started/organisation-key.ts';
import { openFirstEmail } from './pages/getting-started/path.ts';
import { wayOfWorkingPage } from './pages/getting-started/way-of-working.ts';
import { mailboxesPage } from './pages/mailboxes.ts';
import { membersPage } from './pages/members.ts';
import { promptsPage } from './pages/prompts.ts';
import { sortingRulesPage } from './pages/sorting-rules.ts';
import { screenIsBlank, showScreen } from './pages/screen.ts';
import { settingsPage } from './pages/settings.ts';
import { morePage } from './pages/shell.ts';
import { noConnectionPage } from './pages/no-connection.ts';
import { signingInPage } from './pages/signing-in.ts';
import { administrationPage } from './pages/administration.ts';
import { isAdmin, isOperator, needsKey, refreshAttributes, refreshBoards, refreshMe, session } from './session.ts';
import { followTheColourOfThePage } from './ui/appearance.ts';
import { loadBrand } from './ui/brand.ts';
import { Loading } from './ui/molecules/loading.ts';
import { run } from './operation.ts';

/** Who is signed in, and what every page needs of their organisation. Nothing the browser kept outlives the question: who is signed in, or where they act, may not be who was. */
async function whoIsSignedIn(): Promise<Profile> {
  forget('everything');
  const who = await refreshMe();
  await Promise.all([refreshBoards(), refreshAttributes()]);
  return who;
}

/** Asks who is signed in, then shows the page of the address, or the sign-in page. */
async function startApplication(): Promise<void> {
  const token = invitationToken();
  if (token) return invitationPage(token);
  const reset = passwordResetToken();
  if (reset) return newPasswordPage(reset);
  // Nothing on screen yet: say that something is coming rather than show a blank page.
  if (screenIsBlank()) showScreen(Loading(t('common.loading')));
  try {
    const who = await whoIsSignedIn();
    // The server writes on the user's behalf (reply quoting): keep it told of their language.
    if (who.language !== language()) void run(chooseLanguage, language()).catch(() => {});
  } catch (e) {
    // Without a connection nobody is signed out: the same address is tried again, when asked.
    if (isOffline(e)) return noConnectionPage(startApplication);
    if (!isSignedOut(e)) notify(messageOf(e), true);
    session.me = null;
    return signingInPage();
  }
  showPageOfAddress();
}

/** The steps of getting started that have a page of their own; any other address under it leads to a first email. */
function showGettingStarted(part: string): void {
  if (part === 'key' && needsKey()) organisationKeyPage();
  else if (part === 'prompt' && isAdmin()) void firstPromptPage();
  else if (part === 'work' && isAdmin()) void wayOfWorkingPage();
  else void openFirstEmail();
}

/** The form that changes a board a member kept, or the form for a new one: what an address under the boards names when it names no board. */
const showBoardForm = (part: string, id: number | null): void => void editBoardPage(part === 'edit' ? id : null);

/** The attributes, the form that changes one (named by the last part of the address), or the form for a new one. */
function showAttributes(part: string): void {
  if (part === 'new') void editAttributePage(null);
  else if (part === 'edit') void editAttributePage(location.hash.split('/')[3] ?? null);
  else void attributesPage();
}

/** Shows the page of the current URL, once what a reply area holds is kept as its draft: the page that comes reads it again. */
const showPageOfAddress = (): void => void draftSettled().then(showPageNow);

/** Pages report their own failures, so nothing is awaited. */
function showPageNow(): void {
  const r = route();
  leftTheBoard();
  // Every list of threads is a board: one the workflow gives, at the address of its step, or one a member kept, at its number.
  const board = r.page === 'boards' && r.part ? null : originAt(r);
  if (board) void boardPage(board, openAt(board, r));
  else if (r.page === 'prompts' && isAdmin()) void promptsPage(r.part === 'new' ? 'new' : r.id);
  else if (r.page === 'members' && isAdmin()) void membersPage();
  else if (r.page === 'admin' && isOperator()) void administrationPage();
  else if (r.page === 'mailboxes') void mailboxesPage(r.part, r.id, r.query.get('error'), r.query.get('detail') ?? '');
  else if (r.page === 'settings') void settingsPage(r.part);
  else if (r.page === 'boards') showBoardForm(r.part, r.id);
  else if (r.page === 'attributes' && isAdmin()) showAttributes(r.part);
  // Where a new email was written before it was written on a board (decision 0075): an address kept still leads to it.
  else if (r.page === 'new-email') location.hash = composingAt(r, originAt({ page: home(), id: null })!, r.query.get('step') ?? '');
  else if (r.page === 'rules') void sortingRulesPage(r.part ?? '');
  else if (r.page === 'more') morePage(r.part);
  else if (r.page === 'welcome') showGettingStarted(r.part);
  else location.hash = `#/${home()}`;
}

/**
 * One browser acts in one organisation at a time. A tab that comes back to the front after
 * another one chose a different organisation starts over there, rather than show one and act in another.
 * In the same one, the board on screen is read again when it was read a while ago (./pages/coming-back.ts).
 */
async function followTheBrowser(): Promise<void> {
  const shown = session.me?.organization.id;
  if (document.hidden || !shown) return;
  const now = await readMe().catch(() => null);
  if (!now) return;
  if (now.organization.id !== shown) await startApplication();
  else cameBack();
}

/** A page asked to be shown again reads everything again: nothing held for the page that follows an address answers it (./ahead.ts). */
const showPageAgain = (): void => (forgetAhead(), showPageOfAddress());

wireNavigation({ showPage: showPageAgain, showPageAsRead: showPageOfAddress, start: startApplication });
document.addEventListener('visibilitychange', () => void (document.hidden ? draftSettled() : followTheBrowser()));
window.addEventListener('hashchange', () => (invitationToken() || passwordResetToken() ? startApplication() : session.me && showPageOfAddress()));

// Translations first: the brand's tagline and every screen depend on the language.
initI18n()
  .then(() => loadBrand(language()))
  .then((loaded) => {
    session.brand = loaded;
    knowing({ product: loaded.name });
    followTheColourOfThePage();
    // Once the first screen is there, the device keeps the interface as this page loaded it.
    void startApplication().then(keepInterface);
  });
