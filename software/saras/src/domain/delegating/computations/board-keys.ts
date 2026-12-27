// Pure: the keys to a board — what one may let an agent set, and whether one opens anything.
import { STATUS } from '../../../../shared/attribute.ts';
import type { Attribute } from '../../../../shared/attribute.ts';
import type { BoardKeyState } from '../../../../shared/board-key.ts';
import type { OrganizationRow } from '../../model/organization.ts';
import { accept, refuse } from '../../refusal.ts';
import type { Verdict } from '../../refusal.ts';

/** ReqPre of making a key, and of every request made with one: the organisation allows them. */
export const keysAllowed = ({ board_keys }: Pick<OrganizationRow, 'board_keys'>): Verdict<true> => (board_keys ? accept(true) : refuse('forbidden', 'boardKeys.notAllowed'));

/** ReqPre of making a key: what its agent may set are attributes of the organisation. Where a conversation stands is not one: only a member moves it. */
export const maySet = (keys: string[], attributes: Pick<Attribute, 'key'>[]): Verdict<string[]> =>
  keys.every((key) => key !== STATUS && attributes.some((attribute) => attribute.key === key)) ? accept([...new Set(keys)]) : refuse('invalid', 'boardKeys.invalidAttributes');

/** Whether a key opens its board now. That its time is up is told as if it never was; that it is paused is told, since its member can put it right. */
export function opens(state: BoardKeyState | undefined): Verdict<true> {
  if (state === 'open') return accept(true);
  return state === 'paused' ? refuse('forbidden', 'boardKeys.paused') : refuse('unauthenticated', 'auth.keyOnly');
}

/** The key of the value an agent names: by its key, or by its label in any case; what it gave, when none is. */
export function valueNamed({ values }: Pick<Attribute, 'values'>, given: string | null): string | null {
  if (given === null) return null;
  const said = given.trim().toLowerCase();
  return (values.find(({ key }) => key === given) ?? values.find(({ label }) => label.toLowerCase() === said))?.key ?? given;
}
