// A thread as its address shows it. After its `?`, the address names the emails unfolded (the latest
// by default), the email whose reply is being written (none: the reply area is closed), and whether
// the middle of a long thread shows. Everything the reader does to the view is a change of address:
// the way back undoes it, and a link opens the thread as it was sent.

import type { EmailSummary, EmailWithItsReply } from '../../shared/email.ts';
import { readEmail } from '../api/emails.ts';
import { route, showPage } from '../navigation.ts';

/** What the address says after its `?`: the email whose reply is being written, and that every email of the thread is a row. */
export const ANSWERED = 'reply';
const WHOLE = 'all';

/** The address of a thread shown with these emails unfolded (none named: the latest, as a thread opens), and `more` said after its `?`. */
export type HrefOf = (opened: number[] | null, more?: Record<string, string>) => string;

/** What the address may say otherwise of the thread it shows: what is left out stays as it is. */
export interface Otherwise {
  /** The emails unfolded; `null` names none, and the latest is: the thread as it opens. */
  open?: number[] | null;
  answered?: number | null;
  whole?: boolean;
}

/** A thread as it is shown: its emails, those unfolded, those read whole, the latest received, and the address of the same thread shown otherwise. */
export interface Shown {
  emails: EmailSummary[];
  open: Set<number>;
  full: Map<number, EmailWithItsReply>;
  /** The latest email received: it gives the thread its attributes and its step, and is the one a reply answers unless another is chosen. */
  latest: EmailWithItsReply;
  /** The email whose reply is being written, the reply area open under it; none while the reply area is closed. */
  answered: EmailWithItsReply | null;
  /** Whether every email is a row, the middle of a long thread too. */
  whole: boolean;
  at: (otherwise: Otherwise) => string;
}

/** Goes to an address, or shows the page again when it is the one already shown, which an address that does not change would not do. */
export const showAt = (href: string): void => {
  if (location.hash === href) showPage();
  else location.hash = href;
};

const hrefTo = (hrefOf: HrefOf, { open, answered, whole }: Required<Otherwise>): string =>
  hrefOf(open, { ...(answered ? { [ANSWERED]: String(answered) } : {}), ...(whole ? { [WHOLE]: '1' } : {}) });

/**
 * A thread as the address shows it. The emails unfolded are those named, else the latest: an empty list is every email folded, and stays so.
 * The email answered is the one the address names, when it is one received: a sent reply is not an answer to itself, unless the thread holds nothing else.
 * Read whole: the latest received, the email answered, those unfolded, and those a draft waits for, whose first words their row says.
 */
export async function shownOf(emails: EmailSummary[], opened: number[] | null, hrefOf: HrefOf): Promise<Shown> {
  const last = emails[emails.length - 1]!;
  const open = new Set(opened ?? [last.id]);
  const received = emails.filter((e) => !e.sent);
  const latest = (received[received.length - 1] ?? last).id;
  const { query } = route();
  const named = Number(query.get(ANSWERED));
  const answered = emails.find((e) => e.id === named && (!e.sent || e.id === latest))?.id ?? null;
  const drafted = emails.filter((e) => e.replyMode === 'draft').map((e) => e.id);
  const loaded = await Promise.all([...new Set([latest, ...(answered ? [answered] : []), ...drafted, ...open])].map((id) => readEmail(id)));
  const full = new Map(loaded.map((e) => [e.id, e] as const));
  const now = { open: [...open], answered, whole: query.has(WHOLE) };
  return { emails, open, full, latest: full.get(latest)!, answered: answered ? full.get(answered)! : null, whole: now.whole, at: (otherwise) => hrefTo(hrefOf, { ...now, ...otherwise }) };
}
