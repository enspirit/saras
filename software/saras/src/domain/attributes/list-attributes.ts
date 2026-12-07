// ListAttributes — observation: every attribute of the organisation: where an email stands, then
// its own, in the order they were made.
import type { Attribute } from '../../../shared/attribute.ts';
import { operation } from '../operation.ts';
import { attributesOf } from '../state/attributes.ts';
import type { Actor } from '../world.ts';

export const listAttributes = operation({
  name: 'ListAttributes',
  call: ({ db }, { organization }: Actor): Promise<Attribute[]> => attributesOf(db, organization),
});
