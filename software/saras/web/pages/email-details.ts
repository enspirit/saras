// Who an email went to, exactly: its row names its recipients, by their names, on a line that a phone cuts; Details, in the menu of
// the email unfolded, says each of them whole, name and address, with who wrote it, when, and the mailbox it is read in.

import type { Address, EmailWithItsReply } from '../../shared/email.ts';
import { t } from '../i18n.ts';
import { fmtFull } from '../i18n/dates.ts';
import type { Child } from '../ui/dom.ts';
import { infoDialog } from '../ui/molecules/dialog.ts';
import { FactLines, Facts } from '../ui/molecules/facts.ts';
import type { MenuChoice } from '../ui/molecules/menu.ts';

/** One address, as a mail client says it whole: the name, then the address in angle brackets; the address alone without a name. */
export const whole = ({ name, address }: Address): string => (name && name !== address ? `${name} <${address}>` : address);

/** The addresses of a line, one under the other. */
const lines = (list: Address[]): Child => FactLines(list.map(whole));

/** Who wrote it, to whom, in copy, in blind copy (told of an email the mailbox sent, to its members alone), when, where it is read, and about what. */
export function detailsOf(email: EmailWithItsReply): HTMLElement {
  const rows: [string, Child][] = [[t('reading.details.from'), whole({ name: email.fromName, address: email.fromAddr })]];
  if (email.to.length) rows.push([t('reading.details.to'), lines(email.to)]);
  if (email.cc.length) rows.push([t('reading.details.cc'), lines(email.cc)]);
  if (email.bcc.length) rows.push([t('reading.details.bcc'), lines(email.bcc)]);
  rows.push([t('reading.details.date'), fmtFull(email.date)], [t('reading.details.mailbox'), email.mailbox], [t('reading.details.subject'), email.subject]);
  return Facts(rows);
}

/** Details, as the menu of an email unfolded offers it: a dialog says the email's addresses whole. */
export const detailsChoice = (email: EmailWithItsReply): MenuChoice =>
  ({ label: t('reading.details.open'), icon: 'info', onPick: () => void infoDialog({ title: t('reading.details.title'), text: detailsOf(email), closeLabel: t('common.close') }) });
