// ReadEmailAsWritten — observation: the HTML of an email, rebuilt as a document to show in a
// frame. Not found for an email that has none.
import { receivedDocument } from '../../tooling/received-html.ts';
import { operation } from '../operation.ts';
import { Refusal } from '../refusal.ts';
import { emailFor } from '../state/emails.ts';
import type { Actor } from '../world.ts';

export const readEmailAsWritten = operation({
  name: 'ReadEmailAsWritten',
  call: async ({ db }, actor: Actor, id: unknown): Promise<string> => {
    const row = await emailFor(db, actor, id);
    if (!row.body_html) throw new Refusal('notFound', 'emails.notFound');
    return receivedDocument(row.body_html);
  },
});
