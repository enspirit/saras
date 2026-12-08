// ChooseLanguage — a member, or the interface on their behalf, says which language they use.
import { languageGiven } from '../given.ts';
import { operation } from '../operation.ts';
import { keepOfMember } from '../access/state/settings.ts';
import type { Actor } from '../world.ts';

export const chooseLanguage = operation({
  name: 'ChooseLanguage',
  call: async ({ db }, { member }: Actor, value: unknown): Promise<void> => keepOfMember(db, member.id, 'language', languageGiven(value)),
});
