// ForgetSender — who manages a line of the senders takes it away. What it gave stays given.
import { operation } from '../operation.ts';
import { accepted } from '../refusal.ts';
import type { Actor } from '../world.ts';
import { mayManageLine } from './computations/senders.ts';
import { forgetLine, lineFor } from './state/senders.ts';

export const forgetSender = operation({
  name: 'ForgetSender',
  call: async ({ db }, actor: Actor, lineId: number): Promise<void> => {
    const line = await lineFor(db, actor, lineId);
    accepted(mayManageLine(actor, line));
    await forgetLine(db, line.id);
  },
});
