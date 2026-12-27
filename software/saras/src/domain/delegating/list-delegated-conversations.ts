// ListDelegatedConversations — observation: the conversations an AI agent finds on the board of its key, the most recent first, as
// many as it asks for, each in a few words; those that hold every word searched, when it searches.
import type { DelegatedConversations } from '../../../shared/board-key.ts';
import { attributesOf } from '../attributes/state/attributes.ts';
import { searchConditions, searchGiven } from '../emails/computations/search.ts';
import { countThreadsMeeting, threadSummaries } from '../emails/state/threads.ts';
import { operation } from '../operation.ts';
import { conversationTold } from './computations/conversations.ts';
import type { Delegate } from './state/board-keys.ts';
import { withinBoard } from './within-board.ts';

/** How many are told when it is not said: what an agent reads costs its context. */
const TOLD = 30;

export const listDelegatedConversations = operation({
  name: 'ListDelegatedConversations',
  call: async ({ db }, delegate: Delegate, { search, most = TOLD }: { search?: string; most?: number }): Promise<DelegatedConversations> => {
    const asked = withinBoard(delegate, (first) => searchConditions(searchGiven(search), first));
    const attributes = (await attributesOf(db, delegate.actor.organization)).filter(({ system }) => !system);
    const threads = await threadSummaries(db, delegate.actor, asked, most);
    const [total = 0] = await countThreadsMeeting(db, delegate.actor, [asked]);
    return { conversations: threads.map((thread) => conversationTold(thread, attributes)), total };
  },
});
