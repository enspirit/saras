// What a board highlights: what changed since a moment the member chooses, since they last looked (the
// first time they choose nothing), the last 15 minutes to the last 7 days, or nothing; and whether what
// did not change is faded or left out. The choice is the browser's, kept from one page to the next and
// one visit to the next, as the language is, and the same on every board. When their last visit ended is
// the server's (LookIn), and of each place: a board they kept has its own, the process and its steps
// share one (decision 0086).

import { t } from '../i18n.ts';
import { fmtDate, fmtWhen } from '../i18n/dates.ts';
import { lookIn } from '../api/access.ts';
import { showPage } from '../navigation.ts';
import { run } from '../operation.ts';
import { SinceControl } from '../ui/molecules/since-control.ts';
import { Button } from '../ui/atoms/button.ts';
import { boardsChanged, boardsCountSince, session } from '../session.ts';
import { MINUTE, MOMENTS, covering, momentAt as momentFrom } from './moments.ts';
import type { Moment } from './moments.ts';
import type { BoardOrigin } from '../../shared/board-definition.ts';
import type { LookedIn } from '../../shared/member.ts';

const SHOWS = ['fade', 'only'] as const;
type Show = (typeof SHOWS)[number];

const STORAGE_KEY = 'saras.since';

/** What the member chose: a moment, or `none`; since they last looked, until they choose. */
interface Chosen {
  moment: Moment | 'none';
  show: Show;
}

function chosen(): Chosen {
  try {
    const kept = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}') as Partial<Chosen>;
    return { moment: kept.moment === 'none' ? 'none' : (MOMENTS.find((m) => m === kept.moment) ?? 'looked'), show: kept.show === 'only' ? 'only' : 'fade' };
  } catch {
    return { moment: 'looked', show: 'fade' };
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

/** Who is looking, and where: what the server said of their visits is theirs there alone. Kept while the page lives, and nowhere else. */
const looker = (): string => (session.me ? `${session.me.email}/${session.me.organization.id}` : '');

/** The board a member kept that is on screen, by its number; none on the process and its steps, which share one visit. */
let place: number | undefined;
const keyOf = (board?: number): string => `${looker()}/${board ?? 'process'}`;

/** When the last visit to each place ended, as the server said, and when the browser last said the member was looking at it. */
const [visits, said] = [new Map<string, Date | undefined>(), new Map<string, number>()];
const dateOf = (at: string | null): Date | undefined => (at ? new Date(at) : undefined);

/** The server said when the last visit to a place ended, and when the one to the process did. */
function told(board: number | undefined, { since, process }: LookedIn): void {
  visits.set(keyOf(), dateOf(process));
  visits.set(keyOf(board), dateOf(since));
}

/** The member has seen everything on the board on screen: their last visit to it ends now, and it highlights what changes from now on. */
export const seenEverything = (): void =>
  void run(lookIn, { board: place, seen: true }).then((look) => (told(place, look), boardsChanged(), choose({ moment: 'looked' })), () => undefined);

/** Forgets what the server said of the visits: the member signed out. */
export const forgetLooked = (): void => (visits.clear(), said.clear());

/** When a moment is, from now, on the board on screen or, `ofProcess`, on the process. */
const momentAt = (moment: Moment, ofProcess = false): Date | undefined => momentFrom(moment, new Date(), visits.get(keyOf(ofProcess ? undefined : place)));

/** The moment chosen, as a date: what changed since it is highlighted; none when nothing is. */
export const changedSince = (): Date | undefined => ((m) => (m === 'none' ? undefined : momentAt(m)))(chosen().moment);

/** Whether what changed is highlighted at all. */
export const highlighting = (): boolean => chosen().moment !== 'none';

/** The moment the menu counts the steps from: the one chosen, and since the last visit that of the process, whichever board is on screen. */
export const stepsChangedSince = (): Date | undefined => ((m) => (m === 'none' ? undefined : momentAt(m, true)))(chosen().moment);

/** The boards of the menu count what changed since the moment chosen: since the last visit to each, which the server knows; since a span of the clock, from now. */
boardsCountSince(() => {
  const [{ moment }, since] = [chosen(), changedSince()];
  if (moment === 'looked') return { moment, since: { sinceVisit: true } };
  return { moment, since: since ? { changedSince: since.toISOString() } : {} };
});

/** Whether only what changed is shown, what did not being left out rather than faded. */
export const onlyChanged = (): boolean => changedSince() !== undefined && chosen().show === 'only';

/** What a fetch brought in, highlighted: since the shortest moment that goes back to the oldest of it, the last 15 minutes when that is not told. */
export const showBrought = (oldest?: string | null): void => choose({ moment: oldest ? covering(new Date(oldest), new Date()) : '15m' });

/** How long a member is away from a place before they are taken as coming back to it, and how often their browser says they are looking at it, in milliseconds. */
const [AWAY, SAYS_EVERY] = [30 * MINUTE, 5 * MINUTE];

/**
 * Says the member is looking at a place, now and then: the board they kept that the page comes from, or the process. Waited for only where it
 * may move the moment of the board: the first time, or after a while away; otherwise it is said without holding the page.
 */
export async function lookingIn(origin: BoardOrigin): Promise<void> {
  place = 'board' in origin ? origin.board : undefined;
  const [now, key, board] = [Date.now(), keyOf(place), place];
  const last = said.get(key);
  if (last !== undefined && now - last < SAYS_EVERY) return;
  said.set(key, now);
  const asked = run(lookIn, { board }).then((look) => told(board, look), () => undefined);
  if (last === undefined || now - last > AWAY) await asked;
}

const NAMES: Record<Moment, string> = { looked: 'since.looked', '15m': 'since.m15', '1h': 'since.h1', '4h': 'since.h4', today: 'since.today', yesterday: 'since.yesterday', '7d': 'since.d7' };

const SHOW_NAMES: Record<Show, string> = { fade: 'since.fade', only: 'since.only' };

/** Where the control of a board is: `short` on a list, where it says the time of its moment alone, and on a kanban the moment by its name; how many changed since, on the board on screen. */
export interface SinceWhere {
  short?: boolean;
  changed?: number;
}

/** The control of a board, beside its title. */
export function sinceControl({ short = false, changed }: SinceWhere = {}): HTMLElement {
  const { moment, show } = chosen();
  const at = (m: Moment): string => ((when) => (when ? fmtWhen(when.toISOString()) : ''))(momentAt(m));
  const since = changedSince();
  return SinceControl({
    label: t('since.label'), short, changed: since ? changed : undefined, changedLabel: since && t('since.changed', { count: changed ?? 0, when: fmtDate(since.toISOString()) }), clearLabel: t('since.clear'), onClear: () => choose({ moment: 'none' }),
    said: since && moment !== 'none' ? (short ? fmtDate(since.toISOString()) : moment === 'looked' ? t('since.lookedAt', { when: fmtDate(since.toISOString()) }) : t(NAMES[moment])) : null,
    moments: { title: t('since.moments'), choices: MOMENTS.filter((m) => momentAt(m)).map((m) => ({ label: t(NAMES[m]), hint: at(m), current: m === moment, onPick: () => choose({ moment: m }) })) },
    shows: { title: t('since.shows'), choices: SHOWS.map((s) => ({ label: t(SHOW_NAMES[s]), current: s === show, onPick: () => choose({ show: s }) })) },
    note: momentAt('looked') ? t('since.visit') : undefined,
    foot: Button(t('since.seen'), { size: 'small', onClick: seenEverything }),
  });
}
