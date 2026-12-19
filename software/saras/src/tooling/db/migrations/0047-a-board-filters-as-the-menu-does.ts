// A board filters as the menu of the filters does (decision 0115): where a thread stands, its values, its mailbox, whose turn it
// is. What a filter said beyond that (a sender, words, how recent, attachments, what it must not be) is dropped: the board shows
// more, until who manages it says the same with an attribute, which a sorting rule gives. A server of the version before reads
// the filters as they are left, and its form may write those conditions again: this one does not read them.
import type { Migration } from '../migrations.ts';

const sql = `
UPDATE boards SET filter_json = (filter_json::jsonb - 'from' - 'keywords' - 'received' - 'attachment' - 'except')::text
 WHERE filter_json::jsonb ?| ARRAY['from', 'keywords', 'received', 'attachment', 'except'];
`;

export const aBoardFiltersAsTheMenuDoes: Migration = { id: '0047-a-board-filters-as-the-menu-does', sql };
