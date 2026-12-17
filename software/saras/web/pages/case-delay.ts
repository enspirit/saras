// How long a rule waits, as its fields say it: a rule on a stay, in days; a case of the mailbox (decision 0100), in days or in hours
// (decision 0104), or not at all, which is as soon as the conversation stands where it names.
import { MOST_DAYS, MOST_HOURS } from '../../shared/rule.ts';
import type { SortingLineGiven } from '../../shared/rule.ts';
import { t } from '../i18n.ts';
import { Input, Select } from '../ui/atoms/input.ts';
import type { LineStart } from './line-fields.ts';

/** The number: of a stay, seven days for a new one; of a case, its days or its hours, or none, which is any time. */
export const daysOf = (start: LineStart): HTMLInputElement => (start.on === 'in'
  ? Input({ type: 'number', min: 1, max: start.afterHours ? MOST_HOURS : MOST_DAYS, step: 1, value: start.afterHours ?? start.afterDays ?? '', 'aria-label': t('rules.forAtLeast') })
  : Input({ type: 'number', min: 1, max: MOST_DAYS, step: 1, value: start.afterDays ?? 7, 'aria-label': t('rules.forDays') }));

/** Of a case, the unit its delay is said in: days, unless it says hours; the most the number may be follows it. */
export function unitOf(start: LineStart, days: HTMLInputElement): HTMLSelectElement {
  const hours = Boolean(start.afterHours);
  const unit = Select([{ value: 'days', label: t('rules.unitDays'), selected: !hours }, { value: 'hours', label: t('rules.unitHours'), selected: hours }], { 'aria-label': t('rules.unit') });
  unit.addEventListener('change', () => void (days.max = String(unit.value === 'hours' ? MOST_HOURS : MOST_DAYS)));
  return unit;
}

/** The delay of a case, as written: its days or its hours; nothing, where no number is written. */
export const delayWritten = (days: string, unit: HTMLSelectElement): Pick<SortingLineGiven, 'afterDays' | 'afterHours'> =>
  (days ? (unit.value === 'hours' ? { afterHours: Number(days) } : { afterDays: Number(days) }) : {});
