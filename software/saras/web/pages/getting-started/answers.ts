// What a newcomer answered when asked what bothers them about email, kept in this tab until their organisation is set up from
// it: who answers the email, alone or as a team, and the problems they ticked.

import { BOTHERS } from '../../../shared/furnishing.ts';
import type { Answers } from '../../../shared/furnishing.ts';

import { me } from '../../session.ts';

/** Kept for the organisation one is in: who signs out and into another, in the same tab, is asked for it. */
const storageKey = (): string => `saras.bothers.${me().organization.id}`;
const appliedKey = (): string => `saras.furnished.${me().organization.id}`;
const startedKey = (): string => `saras.started.${me().organization.id}`;
/** For how long who got started is shown the tip of the menu, in milliseconds: as long as the server resets without asking (decision 0143). */
const JUST_STARTED = 7 * 24 * 3_600_000;

/** The answers kept in this tab; none when the question was not answered here. */
export function answers(): Answers | null {
  try {
    const kept = JSON.parse(sessionStorage.getItem(storageKey()) ?? 'null') as Partial<Answers> | null;
    const who = kept?.who === 'team' ? 'team' : 'alone';
    const bothers = Array.isArray(kept?.bothers) ? BOTHERS[who].filter((one) => kept.bothers!.includes(one)) : [];
    return bothers.length ? { who, bothers } : null;
  } catch {
    return null;
  }
}

/** Keeps the answers for the pages that follow. */
export function keepAnswers(given: Answers): void {
  try {
    sessionStorage.setItem(storageKey(), JSON.stringify(given));
  } catch {
    // Without storage the answers are not kept: the question is asked again.
  }
}

/** Whether what was proposed from the answers was applied, in this tab. */
export function applied(): boolean {
  try {
    return sessionStorage.getItem(appliedKey()) === 'yes';
  } catch {
    return false;
  }
}

/** Remembers that it was. */
export function keepApplied(): void {
  try {
    sessionStorage.setItem(appliedKey(), 'yes');
  } catch {
    // Without storage nothing is remembered: the question is asked again, and applying twice gives nothing twice.
  }
}

/** Forgets that the answers were applied: what is applied next adds to what the organisation has, and takes nothing away. */
export function forgetApplied(): void {
  try {
    sessionStorage.removeItem(appliedKey());
  } catch {
    // Without storage nothing was kept.
  }
}

/** Forgets the answers, and that they were applied unless `applied` is kept: the question is asked again, as of who arrives. */
export function forgetAnswers(keeping?: 'applied'): void {
  try {
    sessionStorage.removeItem(storageKey());
    if (!keeping) sessionStorage.removeItem(appliedKey());
  } catch {
    // Without storage nothing was kept.
  }
}

/** Whether the organisation got started on this browser a few days ago at most, and its tip was not closed. */
export function justStarted(): boolean {
  try {
    return Date.now() - Number(localStorage.getItem(startedKey()) ?? 0) < JUST_STARTED;
  } catch {
    return false;
  }
}

/** Remembers that it got started now, or forgets it: the tip is closed, or the organisation starts again. */
export function keepStarted(started: boolean): void {
  try {
    if (started) localStorage.setItem(startedKey(), String(Date.now()));
    else localStorage.removeItem(startedKey());
  } catch {
    // Without storage the tip is not shown.
  }
}
