// Where one is in the application, and how a page asks for another. The entry file (app.ts)
// knows every page and says here how to show them, so that pages never import each other in a circle.

/** Whether the screen is small: a phone, where the bar is at the bottom, as the design system says it (small-screens.css). */
export const smallScreen = (): boolean => matchMedia('(max-width: 860px)').matches;

/** Where one starts: the process, a kanban of every step; on a small screen, which has no room for it, the step where it is our turn. */
export const home = (): string => (smallScreen() ? 'inbox' : 'process');

/** `#/page/12`, `#/page/part` or `#/page/part/12`: a page, optionally one of its parts, optionally one thing by its number. */
export function route() {
  const [path, query = ''] = location.hash.replace(/^#\/?/, '').split('?');
  const [page = '', first = '', second = ''] = path.split('/');
  const numbered = /^\d+$/.test(first);
  return { page: page || home(), part: numbered ? '' : first, id: numbered ? Number(first) : second ? Number(second) : null, query: new URLSearchParams(query) };
}

/** The token of the invitation link being opened, when the address is one. */
export const invitationToken = (): string | null => location.hash.match(/^#\/invitation\/([\w-]+)$/)?.[1] || null;

/** The token of the link to a new password being opened, when the address is one. */
export const passwordResetToken = (): string | null => location.hash.match(/^#\/reset-password\/([\w-]+)$/)?.[1] || null;

const wired = { showPage: (): void => {}, showPageAsRead: (): void => {}, start: async (): Promise<void> => {} };

/** Called once by the entry file, with what the three functions below do. */
export const wireNavigation = (functions: typeof wired): void => void Object.assign(wired, functions);

/** Shows the page of the current address again. */
export const showPage = (): void => wired.showPage();

/** Shows the page of the current address again, with what was read for it a moment ago and held for it (./ahead.ts): after a change, what the page read since. */
export const showPageAsRead = (): void => wired.showPageAsRead();

/** Starts over: asks who is signed in, then shows the page of the address, or the sign-in page. */
export const start = (): Promise<void> => wired.start();

/** Goes to another address and shows its page at once, even when the address was already this one. */
export function goTo(hash: string): void {
  location.hash = hash;
  showPage();
}
