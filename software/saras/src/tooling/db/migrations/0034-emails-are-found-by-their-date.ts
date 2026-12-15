// The menu counts, for each board, the threads that changed since a moment (decision 0086): the emails
// that came in since are found by their date, whatever the mailboxes hold.
import type { Migration } from '../migrations.ts';

const sql = `
CREATE INDEX IF NOT EXISTS emails_date ON emails (date);
`;

export const emailsAreFoundByTheirDate: Migration = { id: '0034-emails-are-found-by-their-date', sql };
