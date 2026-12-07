// ListMembers — observation: the members of an organisation, for its administrators: each with
// how many personal mailboxes they connected, and whether they have a second factor.
import type { Member } from '../../../shared/member.ts';
import { operation } from '../operation.ts';
import { membersListed } from '../state/members.ts';
import type { Actor } from '../world.ts';

export const listMembers = operation({
  name: 'ListMembers',
  call: async ({ db }, { organization }: Actor): Promise<Member[]> => (await membersListed(db, organization.id)).map((member) => ({ ...member, createdAt: member.createdAt.toISOString() })),
});
