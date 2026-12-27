// ReadDelegatedConversation — observation: a conversation of the board, its emails the oldest first, each with its text and the names of
// its files. An email is told without the earlier ones it repeats, unless the whole is asked for. It stays unread: a member did not read it.
import type { DelegatedConversationRead } from '../../../shared/board-key.ts';
import { attributesOf } from '../attributes/state/attributes.ts';
import { conversationOf } from '../emails/state/conversation.ts';
import { operation } from '../operation.ts';
import { conversationTold, emailTold } from './computations/conversations.ts';
import type { Delegate } from './state/board-keys.ts';
import { conversationWithin } from './within-board.ts';

export const readDelegatedConversation = operation({
  name: 'ReadDelegatedConversation',
  call: async ({ db }, delegate: Delegate, id: number, whole: boolean = false): Promise<DelegatedConversationRead> => {
    const thread = await conversationWithin(db, delegate, id);
    const attributes = (await attributesOf(db, delegate.actor.organization)).filter(({ system }) => !system);
    const { excerpt: _, ...told } = conversationTold(thread, attributes);
    const emails = await conversationOf(db, delegate.actor, thread.id);
    return { ...told, emails: emails.map((email, index) => emailTold(email, index === 0, whole)) };
  },
});
