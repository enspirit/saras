// SetDelegatedValue — an AI agent gives a conversation of its board a value for an attribute its key lets it set, by its key or its
// label, or takes it away. A conversation whose new value the board does not keep leaves it, and the agent sees it no more.
import { attributeOf } from '../attributes/state/attributes.ts';
import { forgetValue, keepValue } from '../emails/state/emails.ts';
import { operation } from '../operation.ts';
import { Refusal } from '../refusal.ts';
import { valueOf } from '../sorting/set-email-attribute.ts';
import { valueNamed } from './computations/board-keys.ts';
import type { Delegate } from './state/board-keys.ts';
import { conversationWithin } from './within-board.ts';

export const setDelegatedValue = operation({
  name: 'SetDelegatedValue',
  call: async ({ db }, delegate: Delegate, id: number, key: string, given: string | null): Promise<void> => {
    const { emailId } = await conversationWithin(db, delegate, id);
    if (!delegate.key.settable.includes(key)) throw new Refusal('forbidden', 'boardKeys.notSettable');
    const attribute = await attributeOf(db, delegate.actor.organization, key);
    const value = valueOf(attribute, valueNamed(attribute, given));
    await (value === null ? forgetValue(db, emailId, attribute.key) : keepValue(db, emailId, attribute.key, value));
  },
});
