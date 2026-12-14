// What the application remembers between pages: who is signed in, how many emails each box
// holds, the boards of the menu, and the brand of the installation.

import type { Attribute } from '../shared/attribute.ts';
import type { Board } from '../shared/board.ts';
import type { Box } from '../shared/email.ts';
import type { Profile } from '../shared/member.ts';
import { WORKFLOW_KEYS } from '../shared/workflow.ts';
import type { WorkflowKey } from '../shared/workflow.ts';
import { readAttributes } from './api/attributes.ts';
import { readBoards } from './api/boards.ts';
import { readMe } from './api/settings.ts';
import { speak } from './i18n.ts';
import type { Brand } from './ui/brand.ts';

export const session: { me: Profile | null; counts: Partial<Record<Box, number>>; changed?: Partial<Record<Box, number>>; boards: Board[]; attributes: Attribute[]; brand: Brand } = {
  me: null,
  counts: {},
  boards: [],
  attributes: [],
  brand: { name: '', tagline: '', logo: null, logoDark: null, byline: '', credit: '', creditLinks: {}, euHosting: false },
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

/** Asks the server again for the boards of the menu, and remembers them. A failure leaves the menu as it was. */
export async function refreshBoards(): Promise<Board[]> {
  session.boards = await readBoards().catch(() => session.boards);
  return session.boards;
}

/** Asks the server again for the attributes of the organisation, and remembers them. A failure leaves them as they were. */
export async function refreshAttributes(): Promise<Attribute[]> {
  session.attributes = await readAttributes().catch(() => session.attributes);
  return session.attributes;
}
