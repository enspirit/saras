// What a board highlights: its unread conversations (the first time they choose nothing, decision 0112), or
// what changed since a moment the member chooses, since they last looked, the last 15 minutes to the last 7
// days, or nothing; and whether the rest is faded or left out. Never both: unread and new are not mixed. The choice is the browser's, kept from one page to the next and
// one visit to the next, as the language is, and the same on every board. When their last visit ended is
// the server's (LookIn), one for every board (decision 0106). The control is one too, beside the name of
// the product; on a small screen, where that name is not shown, beside the title of the board.

import { t } from '../i18n.ts';
import { fmtDate, fmtWhen } from '../i18n/dates.ts';
import { lookIn } from '../api/access.ts';
import { showPage } from '../navigation.ts';
import { run } from '../operation.ts';
import { SinceControl } from '../ui/molecules/since-control.ts';
import type { SinceChoice, SinceControlOptions } from '../ui/molecules/since-control.ts';
import { Button } from '../ui/atoms/button.ts';
import { boardsChanged, boardsCountSince, session } from '../session.ts';
import { MINUTE, MOMENTS, covering, momentAt as momentFrom } from './moments.ts';
import type { Moment } from './moments.ts';
import type { ThreadSummary } from '../../shared/email.ts';
import type { LookedIn } from '../../shared/member.ts';

const SHOWS = ['fade', 'only'] as const;
type Show = (typeof SHOWS)[number];

const STORAGE_KEY = 'saras.since';

/** What the member chose: what is unread, a moment, or `none`; what is unread, until they choose. */
interface Chosen {
  moment: Moment | 'unread' | 'none';
  show: Show;
}

function chosen(): Chosen {
  try {
    const kept = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}') as Partial<Chosen>;
    return { moment: kept.moment === 'none' ? 'none' : (MOMENTS.find((m) => m === kept.moment) ?? 'unread'), show: kept.show === 'only' ? 'only' : 'fade' };
  } catch {
    return { moment: 'unread', show: 'fade' };
  }
}

/** Keeps a choice, and shows the page again, read since the new moment. */
function choose(change: Partial<Chosen>): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...chosen(), ...change }));
  } catch {
    // Without storage the choice is not kept.
  }
  showPage();
}

/** Who is looking, and where: what the server said of their last visit is theirs there alone. Kept while the page lives, and nowhere else. */
const looker = (): string => (session.me ? `${session.me.email}/${session.me.organization.id}` : '');

/** When the last visit ended, as the server said, and when the browser last said the member was looking, of whom and where. */
const [visits, said] = [new Map<string, Date | undefined>(), new Map<string, number>()];
const told = ({ since }: LookedIn): void => void visits.set(looker(), since ? new Date(since) : undefined);

/** The member has seen everything: their last visit ends now, and every board highlights what changes from now on. */
const seenEverything = (): void =>
  void run(lookIn, { seen: true }).then((look) => (told(look), boardsChanged(), choose({ moment: 'looked' })), () => undefined);

/** Forgets what the server said of the visits: the member signed out. */
export const forgetLooked = (): void => (visits.clear(), said.clear());

/** When a moment is, from now. */
const momentAt = (moment: Moment): Date | undefined => momentFrom(moment, new Date(), visits.get(looker()));

/** The moment chosen, as a date: what changed since it is highlighted; none when nothing is, or what is unread. */
export const changedSince = (): Date | undefined => ((m) => (m === 'none' || m === 'unread' ? undefined : momentAt(m)))(chosen().moment);

/** Whether what changed since a moment is highlighted. */
export const highlighting = (): boolean => !['none', 'unread'].includes(chosen().moment);

/** Whether what is unread is highlighted, in the place of what changed. */
export const highlightingUnread = (): boolean => chosen().moment === 'unread';

/** Whether a conversation stands out: unread, or changed since the moment chosen. */
export const standsOut = (e: ThreadSummary): boolean => (highlightingUnread() ? e.unread > 0 : Boolean(e.changes));

/** Whether a conversation is faded: something is highlighted, and not it. */
export const fadedOut = (e: ThreadSummary): boolean => (highlightingUnread() || changedSince() !== undefined) && !standsOut(e);

/** The boards of the menu count what changed since the moment chosen: since the last visit, which the server knows; since a span of the clock, from now. */
boardsCountSince(() => {
  const [{ moment }, since] = [chosen(), changedSince()];
  if (moment === 'looked') return { moment, since: { sinceVisit: true } };
  return { moment, since: since ? { changedSince: since.toISOString() } : {} };
});

/** Whether only what stands out is shown, the rest being left out rather than faded. */
export const onlyChanged = (): boolean => (highlightingUnread() || changedSince() !== undefined) && chosen().show === 'only';

/** What a fetch brought in, highlighted: since the shortest moment that goes back to the oldest of it, the last 15 minutes when that is not told. */
export const showBrought = (oldest?: string | null): void => choose({ moment: oldest ? covering(new Date(oldest), new Date()) : '15m' });

/** How long a member is away before they are taken as coming back, and how often their browser says they are looking, in milliseconds. */
const [AWAY, SAYS_EVERY] = [30 * MINUTE, 5 * MINUTE];

/**
 * Says the member is looking at a board, now and then, whichever it is. Waited for only where it may move the moment the boards highlight
 * from: the first time, or after a while away; otherwise it is said without holding the page.
 */
export async function lookingIn(): Promise<void> {
  const [now, key] = [Date.now(), looker()];
  const last = said.get(key);
  if (last !== undefined && now - last < SAYS_EVERY) return;
  said.set(key, now);
  const asked = run(lookIn).then(told, () => undefined);
  if (last === undefined || now - last > AWAY) await asked;
}

const NAMES: Record<Moment, string> = { looked: 'since.looked', '15m': 'since.m15', '1h': 'since.h1', '4h': 'since.h4', today: 'since.today', yesterday: 'since.yesterday', '7d': 'since.d7' };

const SHOW_NAMES: Record<Show, string> = { fade: 'since.fade', only: 'since.only' };

/** Where the control is: beside the name of the product, where it says the time of its moment alone; or, `changed` threads of the board on screen since it, beside its title on a small screen. */
export interface SinceWhere {
  changed?: number;
}

/** What the button says of what is highlighted: what is unread, or the moment chosen, in short and in words; nothing when nothing is. */
function saidOf(moment: Chosen['moment'], since: Date | undefined): Pick<SinceControlOptions, 'said' | 'saidLong' | 'icon'> {
  if (moment === 'unread') return { said: t('since.unread'), saidLong: t('since.unreadLong'), icon: 'mail' };
  return { said: since ? fmtDate(since.toISOString()) : null, saidLong: since && (moment === 'looked' ? t('since.lookedAt', { when: fmtWhen(since.toISOString()) }) : t(NAMES[moment as Moment])) };
}

/** The choices of what is highlighted: what is unread, first, then the moments that have a time. */
function highlightsOf(moment: Chosen['moment']): SinceChoice[] {
  const at = (m: Moment): string => ((when) => (when ? fmtWhen(when.toISOString()) : ''))(momentAt(m));
  const unread: SinceChoice = { label: t('since.unreadLong'), current: moment === 'unread', onPick: () => choose({ moment: 'unread' }) };
  return [unread, ...MOMENTS.filter((m) => momentAt(m)).map((m) => ({ label: t(NAMES[m]), hint: at(m), current: m === moment, onPick: () => choose({ moment: m }) }))];
}

/** The control of what the boards highlight. */
export function sinceControl({ changed }: SinceWhere = {}): HTMLElement {
  const { moment, show } = chosen();
  const since = changedSince();
  return SinceControl({
    label: t('since.label'), short: true, small: changed === undefined, changed: since ? changed : undefined, changedLabel: since && t('since.changed', { count: changed ?? 0, when: fmtDate(since.toISOString()) }), clearLabel: t('since.clear'), onClear: () => choose({ moment: 'none' }),
    ...saidOf(moment, since),
    moments: { title: t('since.moments'), choices: highlightsOf(moment) },
    shows: { title: t('since.shows'), choices: SHOWS.map((s) => ({ label: t(SHOW_NAMES[s]), current: s === show, onPick: () => choose({ show: s }) })) },
    note: momentAt('looked') ? t('since.visit') : undefined,
    foot: Button(t('since.seen'), { size: 'small', onClick: seenEverything }),
  });
}
