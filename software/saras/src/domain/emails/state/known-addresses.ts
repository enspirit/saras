// State: the addresses a member has met in the emails they may see: who wrote them, and to whom they were written.
import type { Address } from '../../../../shared/email.ts';
import type { Sql } from '../../../tooling/db.ts';
import { us } from '../computations/sides.ts';
import { SEEN_BY_MEMBER } from './email-summaries.ts';
import type { Actor } from '../../world.ts';

/**
 * Each address met in an email the member may see, with the email's date and the address of its mailbox: who wrote it, those it
 * was written to and copied to, and, of one that is us, those it was copied to blind (a received email tells none); and
 * whether the mailbox wrote to it there. Only the emails whose text of who wrote and who received holds what is searched are
 * read further: a CTE read twice is materialised, and the search would otherwise be asked once every recipient of every email
 * is unpacked, and every email asked whether it is us.
 */
const MET = `WITH seen AS (SELECT e.from_name, e.from_addr, e.to_json, e.cc_json, e.bcc_json, ${us('e')} AS ours, e.date, a.email AS mailbox ${SEEN_BY_MEMBER}
  AND strpos(lower(e.from_name || ' ' || e.from_addr || ' ' || e.to_json || e.cc_json || e.bcc_json), lower($3)) > 0),
met AS (
  SELECT from_name AS name, from_addr AS address, date, mailbox, FALSE AS written FROM seen
  UNION ALL
  SELECT r ->> 'name', r ->> 'address', date, mailbox, ours
  FROM seen, jsonb_array_elements(to_json::jsonb || cc_json::jsonb || CASE WHEN ours THEN bcc_json::jsonb ELSE '[]'::jsonb END) r
  WHERE jsonb_typeof(r) = 'object'
)`;

/**
 * The addresses met that hold what is searched, in their address or in a name they were met under, in any case: the mailbox's own
 * address left out of its emails. Each comes once, under the name it was last met with; those where what is searched begins a word
 * come first, then those the mailbox wrote to (a stranger who writes under the name of a colleague does not come before them),
 * then the most often met, then the most recently.
 */
export async function addressesMet(db: Sql, { member, organization }: Actor, search: string, most: number): Promise<Address[]> {
  return db.query<Address>(
    `${MET}
     SELECT (array_agg(address ORDER BY date DESC))[1] AS address,
            COALESCE((array_agg(name ORDER BY date DESC) FILTER (WHERE COALESCE(name, '') <> ''))[1], '') AS name
     FROM met
     WHERE address LIKE '_%@_%' AND lower(address) <> lower(mailbox)
       AND (strpos(lower(address), lower($3)) > 0 OR strpos(lower(COALESCE(name, '')), lower($3)) > 0)
     GROUP BY lower(address)
     ORDER BY bool_or(strpos(' ' || lower(COALESCE(name, '')) || ' ' || lower(address), ' ' || lower($3)) > 0) DESC, bool_or(written) DESC, count(*) DESC, max(date) DESC, lower(address)
     LIMIT $4`,
    [organization.id, member.id, search, most],
  );
}
