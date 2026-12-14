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
import { Button } from '../ui/atoms/button.ts';
import { session } from '../session.ts';
import { MINUTE, MOMENTS, covering, momentAt as momentFrom } from './moments.ts';
import type { Moment } from './moments.ts';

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

/** When the member last looked, before they came back, in the organisation they are in: none before the server first told it. */
const LOOKED_KEY = 'saras.looked';

/** A short mark of a text, which does not say it: the browser keeps no address. */
const markOf = (text: string): string => [...text].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261).toString(36);

/** Who is looking, and where: what the browser keeps of when they last looked is theirs there alone. */
const looker = (): string => (session.me ? `${markOf(session.me.email)}.${session.me.organization.id}` : '');

function lastLooked(): Date | undefined {
  try {
    const { who, at } = JSON.parse(localStorage.getItem(LOOKED_KEY) ?? '{}') as { who?: string; at?: string };
    return who === looker() && at ? new Date(at) : undefined;
  } catch {
    return undefined;
  }
}

/** Keeps when the member last looked, theirs, in that organisation; or forgets it, once they signed out. Without storage, nothing is kept. */
function keepLooked(at: string | null): void {
  try {
    if (at) localStorage.setItem(LOOKED_KEY, JSON.stringify({ who: looker(), at }));
    else localStorage.removeItem(LOOKED_KEY);
  } catch {
    // Without storage, the boards highlight nothing since the member last looked.
  }
}

/** The member has seen everything: their last visit is now, and the boards highlight what changes from now on. */
const seenEverything = (): void => (keepLooked(new Date().toISOString()), choose({ moment: 'looked' }));

/** Forgets when the member last looked: they signed out. */
export const forgetLooked = (): void => keepLooked(null);

/** When a moment is, from now. */
const momentAt = (moment: Moment): Date | undefined => momentFrom(moment, new Date(), lastLooked());

/** The moment chosen, as a date: what changed since it is highlighted; none when nothing is. */
export const changedSince = (): Date | undefined => ((m) => (m === 'none' ? undefined : momentAt(m)))(chosen().moment);

/** Whether only what changed is shown, what did not being left out rather than faded. */
export const onlyChanged = (): boolean => changedSince() !== undefined && chosen().show === 'only';

/** What a fetch brought in, highlighted: since the shortest moment that goes back to the oldest of it, the last 15 minutes when that is not told. */
export const showBrought = (oldest?: string | null): void => choose({ moment: oldest ? covering(new Date(oldest), new Date()) : '15m' });

/** How long a member is away before they are taken as coming back, and how often their browser says they are looking, in milliseconds. */
const [AWAY, SAYS_EVERY] = [30 * MINUTE, 5 * MINUTE];
/** When the browser last said it, and of whom, where. */
let said = { at: 0, by: '' };

/** Asks when the member looked before: once they come back after a while away, or with nothing kept, that is the moment of the boards. */
async function lookedBefore(): Promise<void> {
  const { before } = await run(lookIn).catch(() => ({ before: null }));
  if (before && (Date.now() - Date.parse(before) > AWAY || !lastLooked())) keepLooked(before);
}

/**
 * Says the member is looking, now and then, in the organisation they are in. Waited for only where it may move the moment of the boards:
 * the first time, of another member or organisation, or after a while away; otherwise it is said without holding the page.
 */
export async function lookingIn(): Promise<void> {
  const [now, by] = [Date.now(), looker()];
  if (by === said.by && now - said.at < SAYS_EVERY) return;
  const back = by !== said.by || now - said.at > AWAY;
  said = { at: now, by };
  const asked = lookedBefore();
  if (back) await asked;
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
    said: since && moment !== 'none' ? (small ? fmtDate(since.toISOString()) : moment === 'looked' ? t('since.lookedAt', { when: fmtDate(since.toISOString()) }) : t(NAMES[moment])) : null,
    moments: { title: t('since.moments'), choices: MOMENTS.filter((m) => momentAt(m)).map((m) => ({ label: t(NAMES[m]), hint: at(m), current: m === moment, onPick: () => choose({ moment: m }) })) },
    shows: { title: t('since.shows'), choices: SHOWS.map((s) => ({ label: t(SHOW_NAMES[s]), current: s === show, onPick: () => choose({ show: s }) })) },
    note: momentAt('looked') ? t('since.visit') : undefined,
    foot: Button(t('since.seen'), { size: 'small', onClick: seenEverything }),
  });
}
