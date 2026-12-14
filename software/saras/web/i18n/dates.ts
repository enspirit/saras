// Dates as the interface shows them, in the reader's locale.
import { locale, t } from '../i18n.ts';
import { agoOf } from './ago.ts';

const asDate = (iso: string): Date => new Date(iso.includes('T') ? iso : `${iso.replace(' ', 'T')}Z`);

export const fmtDate = (iso: string): string => {
  const d = asDate(iso);
  const sameDay = d.toDateString() === new Date().toDateString();
  return sameDay
    ? d.toLocaleTimeString(locale(), { hour: '2-digit', minute: '2-digit' })
    : d.toLocaleDateString(locale(), { day: 'numeric', month: 'short', year: d.getFullYear() === new Date().getFullYear() ? undefined : 'numeric' });
};

/** Day and time, short: for the head of an email or of a reply. */
export const fmtWhen = (iso: string): string => {
  const d = asDate(iso);
  return d.toDateString() === new Date().toDateString() ? fmtDate(iso) : d.toLocaleString(locale(), { day: 'numeric', month: 'short', year: d.getFullYear() === new Date().getFullYear() ? undefined : 'numeric', hour: '2-digit', minute: '2-digit' });
};

export const fmtFull = (iso: string): string => asDate(iso).toLocaleString(locale(), { dateStyle: 'full', timeStyle: 'short' });
export const fmtDay = (iso: string): string => asDate(iso).toLocaleDateString(locale(), { dateStyle: 'medium' });

/** How long ago, under a day: *2 h ago*; null past a day, when its date says it better. */
export function fmtAgo(iso: string, now = Date.now()): string | null {
  const ago = agoOf(asDate(iso).getTime(), now);
  if (!ago) return null;
  if (ago.unit === 'hours') return t('common.ago.hours', { count: ago.count });
  return ago.unit === 'minutes' ? t('common.ago.minutes', { count: ago.count }) : t('common.ago.now');
}

/** A moment as it is said while it is fresh, and as given once it is past a day: asked again as time goes by. */
export const fresh = (iso: string, otherwise: string) => (): string => fmtAgo(iso) ?? otherwise;
