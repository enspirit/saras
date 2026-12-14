// What a board highlights: what changed since a moment the member chooses, since they last looked (the
// first time they choose nothing), the last 15 minutes to the last 7 days, or nothing; and whether what
// did not change is faded or left out. The choice is the browser's, kept from one page to the next and
// one visit to the next, as the language is. When they last looked is the server's (LookIn): it moves on
// once they come back after half an hour away.

import { t } from '../i18n.ts';
import { fmtDate, fmtWhen } from '../i18n/dates.ts';
import { lookIn } from '../api/access.ts';
import { showPage } from '../navigation.ts';
import { run } from '../operation.ts';
import { SinceControl } from '../ui/molecules/since-control.ts';

/** The moments offered, each by how far back it goes: a span, or the start of a day. */
const MOMENTS = ['looked', '15m', '1h', '4h', 'today', 'yesterday', '7d'] as const;
type Moment = (typeof MOMENTS)[number];
const SHOWS = ['fade', 'only'] as const;
type Show = (typeof SHOWS)[number];

const STORAGE_KEY = 'saras.since';
const MINUTE = 60_000;
const SPANS: Partial<Record<Moment, number>> = { '15m': 15 * MINUTE, '1h': 60 * MINUTE, '4h': 240 * MINUTE, '7d': 7 * 1440 * MINUTE };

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

/** When the member last looked, before they came back: none before the server first told it. */
const LOOKED_KEY = 'saras.looked';
const lastLooked = (): Date | undefined => ((kept) => (kept ? new Date(kept) : undefined))(localStorage.getItem(LOOKED_KEY));

/** When a moment is, from now: when they last looked, a span back, or the start of today or of yesterday. */
export function momentAt(moment: Moment, now = new Date()): Date | undefined {
  if (moment === 'looked') return lastLooked();
  const span = SPANS[moment];
  if (span) return new Date(now.getTime() - span);
  const day = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return moment === 'yesterday' ? new Date(day.getTime() - 1440 * MINUTE) : day;
}

/** The moment chosen, as a date: what changed since it is highlighted; none when nothing is. */
export const changedSince = (): Date | undefined => ((m) => (m === 'none' ? undefined : momentAt(m)))(chosen().moment);

/** Whether only what changed is shown, what did not being left out rather than faded. */
export const onlyChanged = (): boolean => changedSince() !== undefined && chosen().show === 'only';

/** What changed in the last 15 minutes, highlighted: what a fetch brought in. */
export const showLastMinutes = (): void => choose({ moment: '15m' });

/** How long a member is away before they are taken as coming back, and how often their browser says they are looking, in milliseconds. */
const [AWAY, SAYS_EVERY] = [30 * MINUTE, 5 * MINUTE];
let said = 0;

/** Says the member is looking, now and then: once they come back after a while away, when they last looked is the moment of the boards. */
export async function lookingIn(): Promise<void> {
  if (Date.now() - said < SAYS_EVERY) return;
  said = Date.now();
  const { before } = await run(lookIn).catch(() => ({ before: null }));
  if (before && (Date.now() - Date.parse(before) > AWAY || !lastLooked())) localStorage.setItem(LOOKED_KEY, before);
}

const NAMES: Record<Moment, string> = { looked: 'since.looked', '15m': 'since.m15', '1h': 'since.h1', '4h': 'since.h4', today: 'since.today', yesterday: 'since.yesterday', '7d': 'since.d7' };

const SHOW_NAMES: Record<Show, string> = { fade: 'since.fade', only: 'since.only' };

/** The control of a board: `small` on a list, where it says the time of its moment alone; on a kanban, the moment by its name. */
export function sinceControl(small = false): HTMLElement {
  const { moment, show } = chosen();
  const at = (m: Moment): string => ((when) => (when ? fmtWhen(when.toISOString()) : ''))(momentAt(m));
  const since = changedSince();
  return SinceControl({
    label: t('since.label'), small, clearLabel: t('since.clear'), onClear: () => choose({ moment: 'none' }),
    said: since && moment !== 'none' ? (small ? fmtDate(since.toISOString()) : t(NAMES[moment])) : null,
    moments: { title: t('since.moments'), choices: MOMENTS.filter((m) => momentAt(m)).map((m) => ({ label: t(NAMES[m]), hint: at(m), current: m === moment, onPick: () => choose({ moment: m }) })) },
    shows: { title: t('since.shows'), choices: SHOWS.map((s) => ({ label: t(SHOW_NAMES[s]), current: s === show, onPick: () => choose({ show: s }) })) },
  });
}
