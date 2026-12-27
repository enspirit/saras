// ReadDelegatedBoard — observation: what the key an AI agent came with opens: the name of the board, until when, and the attributes it may set.
import type { DelegatedBoard } from '../../../shared/board-key.ts';
import { attributesOf } from '../attributes/state/attributes.ts';
import { operation } from '../operation.ts';
import type { Delegate } from './state/board-keys.ts';

export const readDelegatedBoard = operation({
  name: 'ReadDelegatedBoard',
  call: async ({ db }, { actor, key }: Delegate): Promise<DelegatedBoard> => {
    const settable = (await attributesOf(db, actor.organization)).filter((attribute) => key.settable.includes(attribute.key));
    return { board: key.board, expiresAt: key.expiresAt.toISOString(), maySet: settable.map(({ key: named, name, values }) => ({ key: named, name, values: values.map(({ label }) => label) })) };
  },
});
