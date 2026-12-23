// What the application remembers between pages: who is signed in, how many emails each box
// holds, the boards of the menu and the mailboxes their sub-boards are named after, the attributes and the sorting lines of the
// organisation, and the brand of the installation.

import type { Attribute } from '../shared/attribute.ts';
import { BY_MAILBOX } from '../shared/board.ts';
import type { Board, BoardsAsked } from '../shared/board.ts';
import type { Box } from '../shared/email.ts';
import type { Mailbox } from '../shared/mailbox.ts';
import type { Profile } from '../shared/member.ts';
import type { SortingLine } from '../shared/rule.ts';
import { WORKFLOW_KEYS } from '../shared/workflow.ts';
import type { WorkflowKey } from '../shared/workflow.ts';
import { readAttributes } from './api/attributes.ts';
import { readBoards } from './api/boards.ts';
import { readMailboxes } from './api/mailboxes.ts';
import { readSortingLines } from './api/rules.ts';
import { readMe } from './api/settings.ts';
import { speak } from './i18n.ts';
import type { Brand } from './ui/brand.ts';

export const session: { me: Profile | null; counts: Partial<Record<Box, number>>; changed?: Partial<Record<Box, number>>; boards: Board[]; mailboxes: Mailbox[]; attributes: Attribute[]; lines: SortingLine[]; brand: Brand } = {
  me: null,
  counts: {},
  boards: [],
  mailboxes: [],
  attributes: [],
  lines: [],
  brand: { name: '', tagline: '', logo: null, logoDark: null, shortName: null, icon: '/brand/favicon.svg', byline: '', credit: '', creditLinks: {}, euHosting: false },
};

/** The signed-in user. Only called from pages shown after sign-in. */
export const me = (): Profile => session.me as Profile;

export const isAdmin = (): boolean => session.me?.role === 'admin';

/** Whether the person operates the installation: the administration page is theirs. The server decides again on every call. */
export const isOperator = (): boolean => session.me?.operator === true;

/** Whether the path still has to ask for the AI's key: no key is available, and this person may give the organisation's. */
export const needsKey = (): boolean => isAdmin() && !me().hasKey;

/** The dialect a workflow is said in (i18n.ts): its words for the steps and the moves, under `workflows`. The first workflow is said as the interface says it. */
export const dialectOf = (workflow: WorkflowKey): string => (workflow === WORKFLOW_KEYS[0] ? '' : `workflows.${workflow}`);

/** Asks the server again who is signed in, and remembers the answer. The interface then speaks of the workflow of their organisation. */
export async function refreshMe(): Promise<Profile> {
  session.me = await readMe();
  speak(dialectOf(session.me.organization.workflow));
  return session.me;
}

/** Since when the boards count what changed, by the name of the moment the member chose: said by what keeps that choice (pages/since.ts). */
type Counted = () => { moment: string; since: BoardsAsked };
let counted: Counted = () => ({ moment: 'none', since: {} });
export const boardsCountSince = (say: Counted): void => void (counted = say);

/** When the boards were last read, and since which moment. */
let boardsRead = { at: 0, moment: '' };
/** How long what the menu says of the boards answers for a page that is not one of them, in milliseconds. */
const BOARDS_HELD_FOR = 60_000;

/** Asks the server again for the boards of the menu, with what changed in each since the moment chosen, and remembers them, with the mailboxes when a board splits by them. A failure leaves the menu as it was. */
export async function refreshBoards(): Promise<Board[]> {
  const { moment, since } = counted();
  boardsRead = { at: Date.now(), moment };
  session.boards = await readBoards(since).catch(() => session.boards);
  if (session.boards.some(({ split }) => split?.attribute === BY_MAILBOX)) session.mailboxes = await readMailboxes().catch(() => session.mailboxes);
  return session.boards;
}

/** What the menu says of the boards no longer holds: the next page reads them again. */
export const boardsChanged = (): void => void (boardsRead.at = 0);

/** Whether the boards of the menu are to be read again: read a while ago, or since another moment than the one now chosen. */
export const boardsAreOld = (): boolean => Date.now() - boardsRead.at > BOARDS_HELD_FOR || boardsRead.moment !== counted().moment;

/** Asks the server again for the attributes of the organisation, and remembers them. A failure leaves them as they were. */
export async function refreshAttributes(): Promise<Attribute[]> {
  session.attributes = await readAttributes().catch(() => session.attributes);
  return session.attributes;
}

/** Asks the server again for the sorting lines of the organisation, which say what a value is given to, and remembers them. A failure leaves them as they were. */
export async function refreshLines(): Promise<SortingLine[]> {
  session.lines = await readSortingLines().catch(() => session.lines);
  return session.lines;
}
