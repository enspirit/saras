// Pure: the keys to a board — who may make one, and what it may let an agent set.
import { STATUS } from '../../../../shared/attribute.ts';
import type { Attribute } from '../../../../shared/attribute.ts';
import type { OrganizationRow } from '../../model/organization.ts';
import { accept, refuse } from '../../refusal.ts';
import type { Verdict } from '../../refusal.ts';

/** ReqPre of making a key: the organisation allows them. */
export const keysAllowed = ({ board_keys }: Pick<OrganizationRow, 'board_keys'>): Verdict<true> => (board_keys ? accept(true) : refuse('forbidden', 'boardKeys.notAllowed'));

/** ReqPre of making a key: what its agent may set are attributes of the organisation. Where a conversation stands is not one: only a member moves it. */
export const maySet = (keys: string[], attributes: Pick<Attribute, 'key'>[]): Verdict<string[]> =>
  keys.every((key) => key !== STATUS && attributes.some((attribute) => attribute.key === key)) ? accept([...new Set(keys)]) : refuse('invalid', 'boardKeys.invalidAttributes');
